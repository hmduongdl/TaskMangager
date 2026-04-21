#!/bin/bash

echo "🚀 Song Phương Internal Management System - Setup"
echo "=================================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if we're in the right directory
if [ ! -f "backend/package.json" ]; then
    echo -e "${RED}❌ Error: Please run this script from the project root directory${NC}"
    exit 1
fi

echo -e "${YELLOW}📦 Installing new dependencies...${NC}"
cd backend

# Install new dependencies for enhanced features
npm install \
    @nestjs/schedule \
    multer \
    jsonwebtoken \
    @types/multer \
    @types/jsonwebtoken \
    --save

echo -e "${GREEN}✅ Dependencies installed${NC}"

# Create upload directories
echo -e "${YELLOW}📁 Creating upload directories...${NC}"
mkdir -p uploads/files
mkdir -p uploads/chunks
mkdir -p uploads/temp

echo -e "${GREEN}✅ Upload directories created${NC}"

# Database setup
echo -e "${YELLOW}🗄️  Setting up database...${NC}"

# Check if database exists and is accessible
if PGPASSWORD=postgres psql -h localhost -U postgres -d task_manager -c "\q" 2>/dev/null; then
    echo -e "${GREEN}✅ Database connection successful${NC}"

    # Backup current database
    echo -e "${YELLOW}💾 Creating database backup...${NC}"
    PGPASSWORD=postgres pg_dump -h localhost -U postgres -d task_manager > "backup_$(date +%Y%m%d_%H%M%S).sql"
    echo -e "${GREEN}✅ Database backup created${NC}"

    # Apply new schema (you may want to run this manually)
    echo -e "${YELLOW}⚠️  Database migration available at: docs/schema-v2.sql${NC}"
    echo -e "${YELLOW}   Run manually: PGPASSWORD=postgres psql -h localhost -U postgres -d task_manager -f docs/schema-v2.sql${NC}"

else
    echo -e "${RED}❌ Cannot connect to database. Please check your PostgreSQL setup.${NC}"
    echo -e "${YELLOW}   Make sure PostgreSQL is running and credentials in .env are correct${NC}"
fi

# Update environment variables
echo -e "${YELLOW}⚙️  Checking environment configuration...${NC}"

if [ ! -f ".env" ]; then
    echo -e "${YELLOW}📝 Creating .env file from template...${NC}"
    cp .env.example .env
    echo -e "${GREEN}✅ .env file created${NC}"
    echo -e "${YELLOW}   Please update the following variables in .env:${NC}"
    echo "   - JWT_SECRET=<your-super-secret-key>"
    echo "   - FILE_SIGNING_SECRET=<your-file-signing-key>"
    echo "   - API_BASE_URL=http://localhost:3000/api"
else
    echo -e "${GREEN}✅ .env file exists${NC}"
fi

# Add new environment variables if they don't exist
echo -e "${YELLOW}🔧 Adding new environment variables...${NC}"

# File upload settings
if ! grep -q "UPLOAD_DIR" .env; then
    echo "" >> .env
    echo "# File Upload Settings" >> .env
    echo "UPLOAD_DIR=uploads" >> .env
    echo "MAX_FILE_SIZE=2147483648" >> .env
    echo "FILE_SIGNING_SECRET=replace-with-strong-secret" >> .env
    echo "API_BASE_URL=http://localhost:3000/api" >> .env
    echo -e "${GREEN}✅ File upload settings added to .env${NC}"
fi

# AI Bot settings (for future)
if ! grep -q "AI_BOT_ENABLED" .env; then
    echo "" >> .env
    echo "# AI Bot Settings (Future)" >> .env
    echo "AI_BOT_ENABLED=false" >> .env
    echo "OPENAI_API_KEY=your-openai-key" >> .env
    echo -e "${GREEN}✅ AI Bot settings added to .env${NC}"
fi

echo ""
echo -e "${GREEN}🎉 Setup completed successfully!${NC}"
echo ""
echo -e "${YELLOW}📋 Next Steps:${NC}"
echo "1. Update the secrets in .env file"
echo "2. Run the database migration: npm run migration:run"
echo "3. Start the development server: npm run start:dev"
echo "4. Test file upload at: http://localhost:3000/api"
echo ""
echo -e "${YELLOW}📖 Documentation:${NC}"
echo "- API Documentation: docs/API.md"
echo "- Implementation Plan: ../IMPLEMENTATION_PLAN.md"
echo "- Database Schema: docs/schema-v2.sql"
echo ""
echo -e "${GREEN}Happy coding! 🚀${NC}"
