FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY . .
ENV NODE_ENV=production
RUN mkdir -p /app/uploads
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=15s --retries=3 CMD node -e "fetch('http://127.0.0.1:3000/health').then(r=>r.json()).then(j=>{if(j.database!=='connected')process.exit(1)}).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
