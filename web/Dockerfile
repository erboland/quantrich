# Any host that runs containers (Fly.io, Render, Railway, a VPS). Node 24 ships OpenSSL 3.5,
# so the full-handshake cross-check also speaks post-quantum.
FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app ./
EXPOSE 3210
CMD ["npm", "start"]
