FROM node:22-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY server.mjs ./
COPY index.html ./
COPY css ./css
COPY js ./js
COPY img ./img
ENV PORT=8899 ADMIN_PWD=8888 DATA_FILE=/data/db.json
RUN mkdir -p /data
EXPOSE 8899
CMD ["node", "server.mjs"]
