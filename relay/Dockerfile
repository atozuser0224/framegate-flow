FROM node:22-alpine

WORKDIR /srv/app

COPY package.json ./
RUN npm install --omit=dev

COPY server.mjs ./
COPY public ./public

ENV PORT=18745
ENV BIND_HOST=0.0.0.0
ENV STATE_PATH=/srv/app/data/relay-state.json
ENV PUBLIC_DIR=/srv/app/public

RUN mkdir -p /srv/app/data

EXPOSE 18745

CMD ["node", "server.mjs"]
