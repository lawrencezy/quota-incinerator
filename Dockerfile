# 额度焚化炉：用 Nginx 提供静态文件，镜像约 50 MB
FROM nginx:alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY docs/ /usr/share/nginx/html/
EXPOSE 80
