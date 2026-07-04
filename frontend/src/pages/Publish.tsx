import { useEffect, useState } from "react";
import {
  Form,
  Input,
  TextArea,
  Button,
  Toast,
  NavBar,
  Space,
  Modal,
} from "antd-mobile";
import { useNavigate } from "react-router-dom";
import AMapLoader from "@amap/amap-jsapi-loader";
import { useCreateListing } from "@/hooks/useListings";
import { extractError, api } from "@/lib/api";
import type { STSResponse } from "@/lib/types";

const HOUSE_TYPES = ["整租", "合租", "转租"];
const ROOM_TYPES = ["单间", "一室一厅", "两室", "三室", "其他"];
const RENT_OPTIONS = [1, 3, 6, 12];

declare global {
  interface Window {
    _AMapSecurityConfig?: { securityJsCode: string };
    _pickedCenter?: { lng: number; lat: number };
    AMap?: any;
  }
}

export default function PublishPage() {
  const nav = useNavigate();
  const [form] = Form.useForm();
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const create = useCreateListing();
  const [pickerVisible, setPickerVisible] = useState(false);
  const [amap, setAmap] = useState<{
    AMap: any;
    point: { lng: number; lat: number };
  } | null>(null);

  useEffect(() => {
    const key = import.meta.env.VITE_AMAP_KEY;
    const sec = import.meta.env.VITE_AMAP_SECURITY_CODE;
    if (!key || !sec) return;
    (window as any)._AMapSecurityConfig = { securityJsCode: sec };
    AMapLoader.load({
      key,
      version: "2.0",
      plugins: ["AMap.Geocoder"],
    })
      .then((AMap: any) => setAmap({ AMap, point: { lng: 121.4737, lat: 31.2304 } }))
      .catch(() => null);
  }, []);

  function pickPoint() {
    if (!amap) {
      Toast.show({ content: "未配置高德 Key，已默认上海", icon: "fail" });
      form.setFieldsValue({ city: "上海", longitude: 121.4737, latitude: 31.2304 });
      return;
    }
    const { AMap, point } = amap;
    Modal.confirm({
      title: "地图选点",
      content: "在打开的地图中点击目标位置,系统会自动填入城市与经纬度。",
      onConfirm: () => {
        const div = document.createElement("div");
        div.id = "amap-picker";
        Object.assign(div.style, { width: "100%", height: "60vh" });
        Modal.show({
          title: "点击地图选点",
          content: <div id="amap-picker-inner" style={{ width: "100%", height: "60vh" }} />,
          actions: [{ key: "ok", text: "使用此处" }],
          onAction: () => {
            const center = (window as any)._pickedCenter;
            if (center) {
              form.setFieldsValue({
                city: form.getFieldValue("city") || "上海",
                longitude: center.lng,
                latitude: center.lat,
              });
            }
          },
        });
        setTimeout(() => {
          const map = new AMap.Map("amap-picker-inner", { zoom: 13, center: [point.lng, point.lat] });
          map.on("click", (e: any) => {
            (window as any)._pickedCenter = e.lnglat;
          });
        }, 100);
      },
    });
  }

  async function uploadFiles(files: FileList | File[]) {
    setUploading(true);
    try {
      const arr = Array.from(files).slice(0, 9);
      const urls: string[] = [];
      for (const f of arr) {
        const sts = await api
          .post<STSResponse>("/api/v1/upload/sts", {
            filename: f.name,
            content_type: f.type || "image/jpeg",
          })
          .then((r) => r.data);
        if (sts._mock) {
          const fd = new FormData();
          fd.append("file", f, "mock-" + Date.now() + "-" + f.name);
          const res = await api.post(sts.upload_url!, fd, {
            headers: { "Content-Type": "multipart/form-data" },
          });
          urls.push("http://localhost:8000" + res.data.url);
        } else {
          // Demo 简化: 不实现完整 OSS 直传表单,改为本地回退。
          const fd = new FormData();
          fd.append("file", f);
          const res = await api.post("/api/v1/upload/local", fd);
          urls.push("http://localhost:8000" + res.data.url);
        }
      }
      setImages((prev) => [...prev, ...urls].slice(0, 9));
      Toast.show({ icon: "success", content: `已上传 ${urls.length} 张图片` });
    } catch (err) {
      Toast.show({ icon: "fail", content: extractError(err) });
    } finally {
      setUploading(false);
    }
  }

  async function onSubmit(values: {
    title: string;
    description?: string;
    city: string;
    district?: string;
    address_detail?: string;
    longitude?: number;
    latitude?: number;
    house_type?: string;
    room_type?: string;
    min_rent_months: number;
    is_short_term?: boolean;
    price?: number;
  }) {
    if (!values.longitude || !values.latitude) {
      Toast.show({ icon: "fail", content: "请先在地图上选点" });
      return;
    }
    try {
      await create.mutateAsync({
        title: values.title,
        description: values.description,
        city: values.city,
        district: values.district,
        address_detail: values.address_detail,
        longitude: values.longitude,
        latitude: values.latitude,
        house_type: values.house_type,
        room_type: values.room_type,
        min_rent_months: values.min_rent_months,
        is_short_term: values.is_short_term ?? true,
        price: values.price,
        images,
      });
      Toast.show({ icon: "success", content: "房源发布成功" });
      nav("/", { replace: true });
    } catch (err) {
      Toast.show({ icon: "fail", content: extractError(err) });
    }
  }

  return (
    <div>
      <NavBar onBack={() => nav(-1)}>发布房源</NavBar>
      <Form
        form={form}
        layout="vertical"
        onFinish={onSubmit}
        initialValues={{ min_rent_months: 1, is_short_term: true, city: "上海" }}
        style={{ padding: 16 }}
      >
        <Form.Item name="title" label="标题" rules={[{ required: true, max: 100 }]}>
          <Input placeholder="如: 地铁 1 号线 静安寺 一室一厅短租" />
        </Form.Item>

        <Form.Item label="图片(最多 9 张)">
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {images.map((url, idx) => (
              <div key={url} style={{ position: "relative" }}>
                <img src={url} width={80} height={80} style={{ borderRadius: 6, objectFit: "cover" }} />
                <a
                  onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                  style={{
                    position: "absolute",
                    top: -6,
                    right: -6,
                    width: 20,
                    height: 20,
                    borderRadius: 10,
                    background: "rgba(0,0,0,.6)",
                    color: "#fff",
                    textAlign: "center",
                    lineHeight: "20px",
                  }}
                >
                  ×
                </a>
              </div>
            ))}
            {images.length < 9 && (
              <label style={{ display: "inline-block" }}>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  style={{ display: "none" }}
                  onChange={(e) => e.target.files && uploadFiles(e.target.files)}
                />
                <div
                  style={{
                    width: 80,
                    height: 80,
                    borderRadius: 6,
                    border: "1px dashed #c8c8c8",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#999",
                  }}
                >
                  {uploading ? "…" : "+"}
                </div>
              </label>
            )}
          </div>
        </Form.Item>

        <Form.Item label="地址">
          <Space block style={{ "--gap": "8px" } as React.CSSProperties}>
            <Button size="mini" onClick={pickPoint}>📍 地图选点</Button>
            <span className="muted" style={{ fontSize: 12 }}>
              {!form.getFieldValue("longitude") ? "尚未选点" : "已选点"}
            </span>
          </Space>
          <div style={{ display: "none" }}>
            <Form.Item name="city" rules={[{ required: true }]}>
              <Input />
            </Form.Item>
            <Form.Item name="longitude"><Input /></Form.Item>
            <Form.Item name="latitude"><Input /></Form.Item>
          </div>
          <Form.Item name="district" label="区/商圈" style={{ marginTop: 8 }}>
            <Input placeholder="如: 静安区" />
          </Form.Item>
          <Form.Item name="address_detail" label="详细地址">
            <Input placeholder="小区/门牌号" />
          </Form.Item>
        </Form.Item>

        <Form.Item name="house_type" label="出租类型" rules={[{ required: true }]}>
          <div className="tag-row">
            {HOUSE_TYPES.map((t) => (
              <Button
                key={t}
                size="mini"
                onClick={() => form.setFieldValue("house_type", t)}
                color={form.getFieldValue("house_type") === t ? "primary" : "default"}
              >
                {t}
              </Button>
            ))}
          </div>
        </Form.Item>

        <Form.Item name="room_type" label="户型" rules={[{ required: true }]}>
          <div className="tag-row">
            {ROOM_TYPES.map((t) => (
              <Button
                key={t}
                size="mini"
                onClick={() => form.setFieldValue("room_type", t)}
                color={form.getFieldValue("room_type") === t ? "primary" : "default"}
              >
                {t}
              </Button>
            ))}
          </div>
        </Form.Item>

        <Form.Item
          name="min_rent_months"
          label="最短租期(个月)"
          rules={[{ required: true }]}
        >
          <div className="tag-row">
            {RENT_OPTIONS.map((m) => (
              <Button
                key={m}
                size="mini"
                onClick={() => form.setFieldValue("min_rent_months", m)}
                color={form.getFieldValue("min_rent_months") === m ? "primary" : "default"}
              >
                {m}
              </Button>
            ))}
          </div>
        </Form.Item>

        <Form.Item name="price" label="月租金(¥)(仅记录,不对外显示)">
          <Input type="number" placeholder="如: 3500" />
        </Form.Item>

        <Form.Item name="description" label="备注/描述">
          <TextArea
            maxLength={500}
            placeholder="家具家电、押付比例、入住要求等"
            autoSize={{ minRows: 3, maxRows: 6 }}
            showCount
          />
        </Form.Item>

        <Button
          block
          color="primary"
          type="submit"
          loading={create.isPending}
          disabled={pickerVisible}
        >
          提交发布
        </Button>
      </Form>
    </div>
  );
}
