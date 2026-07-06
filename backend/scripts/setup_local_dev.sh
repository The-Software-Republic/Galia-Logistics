#!/bin/bash
# Setup local development environment

set -e

PROJECT_ROOT="$( cd "$( dirname "${BASH_SOURCE[0]}" )/../.." && pwd )"
BACKEND_DIR="$PROJECT_ROOT/backend"

echo "🔧 Setting up Galia Logistics for local development..."

# Load environment
export $(cat $PROJECT_ROOT/.env.local | grep -v '#' | xargs)

cd $BACKEND_DIR

# Create virtual environment if needed
if [ ! -d "venv" ]; then
    echo "📦 Creating Python virtual environment..."
    python3 -m venv venv
fi

# Activate venv
source venv/bin/activate

# Install dependencies
echo "📥 Installing Python dependencies..."
pip install -q -r requirements.txt

# Run migrations
echo "🗄️  Running database migrations..."
python manage.py migrate --settings=clienthub.settings

# Create demo user
echo "👤 Creating demo user (root/demo)..."
python manage.py shell --settings=clienthub.settings <<EOF
from django.contrib.auth import get_user_model
User = get_user_model()

# Delete existing demo user if exists
User.objects.filter(username='root').delete()

# Create new demo user
user = User.objects.create_superuser(
    username='root',
    email='root@galia.local',
    password='demo'
)
print(f"✅ Created user: {user.username}")
EOF

# Seed demo data
echo "🌱 Seeding demo data..."
python manage.py seed_demo_data --clear 2>/dev/null || echo "⚠️  Demo data seed skipped (may need PostgreSQL)"

echo ""
echo "✅ Local development setup complete!"
echo ""
echo "🚀 To start the backend, run:"
echo "   cd backend && source venv/bin/activate && python manage.py runserver 0.0.0.0:8000"
echo ""
echo "🚀 To start the frontend, run (in another terminal):"
echo "   cd frontend && npm run dev"
echo ""
echo "🌐 Frontend will be available at: http://localhost:5173"
echo "📡 Backend API at: http://localhost:8000/api"
echo "👤 Demo user: root / demo"
