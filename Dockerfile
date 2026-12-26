FROM nginx:1.27-alpine

COPY index.html /usr/share/nginx/html/index.html
COPY terms-of-service.html privacy-policy.html acceptable-use-policy.html /usr/share/nginx/html/
COPY style.css /usr/share/nginx/html/style.css
COPY app.js /usr/share/nginx/html/app.js
COPY assets/ /usr/share/nginx/html/assets/
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
