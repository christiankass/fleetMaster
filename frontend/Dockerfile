# Dockerfile pour le frontend React
FROM node:18-alpine

WORKDIR /app

# Copier les fichiers package.json
COPY package.json yarn.lock* ./

# Installer les dépendances
RUN npm install

# Copier le code source
COPY . .

# Exposer le port
EXPOSE 3000

# Commande par défaut
CMD ["npm", "start"]