-- 真实租房 - 数据库初始化脚本(PostGIS 扩展)
-- 该文件由 docker-compose 在首次启动时挂载到 /docker-entrypoint-initdb.d/

CREATE EXTENSION IF NOT EXISTS postgis;
