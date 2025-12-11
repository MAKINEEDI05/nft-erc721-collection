# Use Node.js LTS version
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy package.json and package-lock.json
COPY package*.json ./

# Install project dependencies
RUN npm install

# Copy the rest of the project files
COPY . .

# Compile the smart contracts
RUN npx hardhat compile

# Default command: run test suite
CMD ["npx", "hardhat", "test"]
