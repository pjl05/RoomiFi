import json
from pathlib import Path

from fastapi import APIRouter, File, HTTPException, UploadFile
from sqlalchemy import select
from sqlalchemy import func as sql_func

from geoalchemy2.functions import (
    ST_Distance,
    ST_DWithin,
    ST_GeomFromText,
    ST_MakePoint,
    ST_SetSRID,
)
from geoalchemy2.shape import to_shape

from app.deps.auth import CurrentUser, DbSession
from app.models import Listing
from app.schemas.listing import (
    ListingCreate,
    ListingListOut,
    ListingOut,
    ListingPatch,
    ListingUpdate,
)
from app.services.oss import make_oss_sts

router = APIRouter(prefix="/api/v1/listings", tags=["listings"])

UPLOAD_DIR = Path("uploads")


def _to_out(listing: Listing, lng: float | None = None, lat: float | None = None):
    """把 ORM 模型转 schema，顺便把 location 转回经纬度。"""
    obj = ListingOut.model_validate(listing).model_dump()
    if listing.location is not None:
        point = to_shape(listing.location)
        obj["longitude"] = round(point.x, 6)
        obj["latitude"] = round(point.y, 6)
    return obj


@router.post("", response_model=ListingOut, summary="发布房源")
def create_listing(payload: ListingCreate, user: CurrentUser, db: DbSession):
    point_wkt = f"POINT({payload.longitude} {payload.latitude})"
    listing = Listing(
        user_id=user.id,
        title=payload.title,
        description=payload.description,
        city=payload.city,
        district=payload.district,
        address_detail=payload.address_detail,
        location=ST_SetSRID(ST_GeomFromText(point_wkt), 4326),
        house_type=payload.house_type,
        room_type=payload.room_type,
        min_rent_months=payload.min_rent_months,
        is_short_term=payload.is_short_term,
        price=payload.price,
        images=payload.images,
        video=payload.video,
    )
    db.add(listing)
    db.commit()
    db.refresh(listing)
    return _to_out(listing)


@router.put("/{listing_id}", response_model=ListingOut, summary="编辑房源")
def update_listing(listing_id: int, payload: ListingUpdate, user: CurrentUser, db: DbSession):
    listing = db.get(Listing, listing_id)
    if not listing:
        raise HTTPException(status_code=404, detail="房源不存在")
    if listing.user_id != user.id:
        raise HTTPException(status_code=403, detail="无权操作")

    data = payload.model_dump(exclude_unset=True)
    if "longitude" in data and "latitude" in data and data["longitude"] is not None:
        lng = data.pop("longitude")
        lat = data.pop("latitude")
        point_wkt = f"POINT({lng} {lat})"
        listing.location = ST_SetSRID(ST_GeomFromText(point_wkt), 4326)
    for k, v in data.items():
        setattr(listing, k, v)
    db.add(listing)
    db.commit()
    db.refresh(listing)
    return _to_out(listing)


@router.patch("/{listing_id}/status", response_model=ListingOut, summary="切换出租/已租状态")
def patch_status(listing_id: int, payload: ListingPatch, user: CurrentUser, db: DbSession):
    listing = db.get(Listing, listing_id)
    if not listing:
        raise HTTPException(status_code=404, detail="房源不存在")
    if listing.user_id != user.id:
        raise HTTPException(status_code=403, detail="无权操作")
    listing.is_rented = payload.is_rented
    db.add(listing)
    db.commit()
    db.refresh(listing)
    return _to_out(listing)


@router.delete("/{listing_id}", summary="下架/删除房源")
def delete_listing(listing_id: int, user: CurrentUser, db: DbSession):
    listing = db.get(Listing, listing_id)
    if not listing:
        raise HTTPException(status_code=404, detail="房源不存在")
    if listing.user_id != user.id:
        raise HTTPException(status_code=403, detail="无权操作")
    db.delete(listing)
    db.commit()
    return {"ok": True}


@router.get("/{listing_id}", response_model=ListingOut, summary="房源详情")
def get_listing(listing_id: int, db: DbSession):
    listing = db.get(Listing, listing_id)
    if not listing:
        raise HTTPException(status_code=404, detail="房源不存在")
    listing.views = (listing.views or 0) + 1
    db.add(listing)
    db.commit()
    db.refresh(listing)
    return _to_out(listing)


@router.get("", response_model=ListingListOut, summary="房源列表(支持附近筛选)")
def list_listings(
    db: DbSession,
    lng: float | None = None,
    lat: float | None = None,
    radius: int = 5000,
    city: str | None = None,
    house_type: str | None = None,
    room_type: str | None = None,
    min_rent_months: int | None = None,
    is_short_term: bool | None = None,
    only_available: bool = True,
    limit: int = 20,
    offset: int = 0,
):
    q = select(Listing)
    if only_available:
        q = q.where(Listing.is_rented.is_(False))
    if city:
        q = q.where(Listing.city == city)
    if house_type:
        q = q.where(Listing.house_type == house_type)
    if room_type:
        q = q.where(Listing.room_type == room_type)
    if min_rent_months is not None:
        q = q.where(Listing.min_rent_months >= min_rent_months)
    if is_short_term is not None:
        q = q.where(Listing.is_short_term.is_(is_short_term))

    if lng is not None and lat is not None:
        user_point = ST_SetSRID(ST_MakePoint(lng, lat), 4326)
        q = q.where(ST_DWithin(Listing.location, user_point, radius))
        q = q.order_by(ST_Distance(Listing.location, user_point))
    else:
        q = q.order_by(Listing.created_at.desc())

    q = q.limit(limit).offset(offset)
    rows = db.execute(q).scalars().all()

    items: list[dict] = []
    if lng is not None and lat is not None:
        user_point = ST_SetSRID(ST_MakePoint(lng, lat), 4326)
        for r in rows:
            item = _to_out(r)
            try:
                dist = db.execute(
                    select(ST_Distance(r.location, user_point))
                ).scalar_one()
                item["distance_m"] = float(dist) if dist is not None else None
            except Exception:
                item["distance_m"] = None
            items.append(item)
    else:
        items = [_to_out(r) for r in rows]

    total_q = select(sql_func.count()).select_from(q.subquery())
    total = int(db.execute(total_q).scalar_one() or 0)
    return ListingListOut(items=[ListingOut.model_validate(i) for i in items], total=total)


@router.get("/me/mine", response_model=ListingListOut, summary="我发布的房源")
def my_listings(user: CurrentUser, db: DbSession, limit: int = 50, offset: int = 0):
    q = (
        select(Listing)
        .where(Listing.user_id == user.id)
        .order_by(Listing.created_at.desc())
        .limit(limit)
        .offset(offset)
    )
    rows = db.execute(q).scalars().all()
    total = int(
        db.execute(
            select(sql_func.count(Listing.id)).where(Listing.user_id == user.id)
        ).scalar_one()
        or 0
    )
    return ListingListOut(items=[ListingOut.model_validate(_to_out(r)) for r in rows], total=total)


# ============= 上传相关 =============

upload_router = APIRouter(prefix="/api/v1/upload", tags=["upload"])


@upload_router.post("/sts", summary="获取 OSS 直传凭证")
def get_sts(payload: dict):
    filename = payload.get("filename") or "image.jpg"
    content_type = payload.get("content_type") or "image/jpeg"
    return make_oss_sts(filename=filename, content_type=content_type)


@upload_router.post("/local", summary="本地直传(OSS 未配置时回退)")
async def upload_local(file: UploadFile = File(...)):
    """OSS 未配置时本地保存,前端根据 sts._mock=True 时调用此接口。"""
    if not file.filename:
        raise HTTPException(status_code=400, detail="缺少文件名")

    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    save_path = UPLOAD_DIR / file.filename

    content = await file.read()
    if len(content) > 50 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="文件超过 50MB")
    save_path.write_bytes(content)
    return {
        "url": f"/uploads/{file.filename}",
        "size": len(content),
        "filename": file.filename,
    }
