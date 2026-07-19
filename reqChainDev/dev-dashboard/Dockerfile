FROM node:20-alpine
WORKDIR /app
# Install docker so the API routes can execute docker commands
RUN apk add --no-cache docker-cli docker-cli-compose
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
