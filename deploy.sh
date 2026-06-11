#!/bin/bash
# =====================================================
#  WaitReward — سكريبت النشر الكامل
#  GitHub + Vercel (Backend + Frontend) + Supabase
# =====================================================

set -e  # وقف عند أي خطأ

# ── ألوان الطرفية ─────────────────────────────────
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m'

log()  { echo -e "${GREEN}✅ $1${NC}"; }
info() { echo -e "${BLUE}ℹ️  $1${NC}"; }
warn() { echo -e "${YELLOW}⚠️  $1${NC}"; }
err()  { echo -e "${RED}❌ $1${NC}"; exit 1; }

echo ""
echo -e "${BLUE}╔══════════════════════════════════════╗${NC}"
echo -e "${BLUE}║     WaitReward — نشر المشروع         ║${NC}"
echo -e "${BLUE}╚══════════════════════════════════════╝${NC}"
echo ""

# =====================================================
# 0. التحقق من الأدوات المطلوبة
# =====================================================
info "جاري التحقق من الأدوات..."

command -v git    >/dev/null 2>&1 || err "git غير مثبت — ثبّته أولاً"
command -v node   >/dev/null 2>&1 || err "node غير مثبت"
command -v npm    >/dev/null 2>&1 || err "npm غير مثبت"
command -v psql   >/dev/null 2>&1 || warn "psql غير مثبت — سيتم تخطي رفع قاعدة البيانات"

# تثبيت Vercel CLI و GitHub CLI إن لم يكونا موجودين
if ! command -v vercel >/dev/null 2>&1; then
  info "جاري تثبيت Vercel CLI..."
  npm install -g vercel
fi

if ! command -v gh >/dev/null 2>&1; then
  info "جاري تثبيت GitHub CLI..."
  # Linux
  if [ -f /etc/debian_version ]; then
    curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg | sudo dd of=/usr/share/keyrings/githubcli-archive-keyring.gpg
    echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" | sudo tee /etc/apt/sources.list.d/github-cli.list > /dev/null
    sudo apt update && sudo apt install gh -y
  # Mac
  elif command -v brew >/dev/null 2>&1; then
    brew install gh
  else
    err "ثبّت GitHub CLI يدوياً من: https://cli.github.com"
  fi
fi

log "جميع الأدوات جاهزة"

# =====================================================
# 1. جمع المعلومات من المستخدم
# =====================================================
echo ""
echo -e "${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${YELLOW}  أدخل المعلومات المطلوبة:${NC}"
echo -e "${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

read -p "🐙 اسم مستخدم GitHub: " GITHUB_USER
read -p "📦 اسم الـ Repository (مثال: waitreward): " REPO_NAME
read -s -p "🔑 GitHub Token (من github.com/settings/tokens): " GITHUB_TOKEN
echo ""
read -s -p "🗄️  Supabase DATABASE_URL (postgresql://postgres:...): " DATABASE_URL
echo ""
read -s -p "🔺 Vercel Token (من vercel.com/account/tokens): " VERCEL_TOKEN
echo ""
read -s -p "🤖 Anthropic API Key (sk-ant-...): " ANTHROPIC_API_KEY
echo ""

# التحقق من المدخلات
[ -z "$GITHUB_USER" ]    && err "اسم مستخدم GitHub فارغ"
[ -z "$REPO_NAME" ]      && err "اسم الـ Repository فارغ"
[ -z "$GITHUB_TOKEN" ]   && err "GitHub Token فارغ"
[ -z "$DATABASE_URL" ]   && err "DATABASE_URL فارغ"
[ -z "$VERCEL_TOKEN" ]   && err "Vercel Token فارغ"
[ -z "$ANTHROPIC_API_KEY" ] && err "Anthropic API Key فارغ"

echo ""
log "تم استلام جميع المعلومات"

# =====================================================
# 2. رفع قاعدة البيانات على Supabase
# =====================================================
echo ""
info "جاري رفع Schema على Supabase..."

if command -v psql >/dev/null 2>&1; then
  psql "$DATABASE_URL" -f "$(dirname "$0")/database/schema.sql" \
    && log "تم رفع قاعدة البيانات بنجاح 🗄️" \
    || warn "فشل رفع قاعدة البيانات — ارفعها يدوياً من Supabase SQL Editor"
else
  warn "psql غير موجود — افتح Supabase → SQL Editor والصق محتوى database/schema.sql يدوياً"
fi

# =====================================================
# 3. إنشاء ملفات .env
# =====================================================
info "جاري إنشاء ملفات البيئة..."

# Backend .env
cat > "$(dirname "$0")/backend/.env" << EOF
DATABASE_URL=${DATABASE_URL}
PORT=3001
NODE_ENV=production
JWT_SECRET=$(openssl rand -hex 32)
JWT_EXPIRES_IN=7d
ANTHROPIC_API_KEY=${ANTHROPIC_API_KEY}
POINTS_PER_MINUTE=3
REVIEW_BONUS_POINTS=50
EOF

log "تم إنشاء backend/.env"

# =====================================================
# 4. إنشاء Repository على GitHub
# =====================================================
echo ""
info "جاري إنشاء Repository على GitHub..."

# دخول GitHub CLI باستخدام Token
echo "$GITHUB_TOKEN" | gh auth login --with-token 2>/dev/null || true

# إنشاء الـ repo
gh repo create "$REPO_NAME" --public --description "WaitReward - نظام مكافآت انتظار مناديب التوصيل" 2>/dev/null \
  && log "تم إنشاء Repository: github.com/$GITHUB_USER/$REPO_NAME" \
  || warn "الـ Repository موجود مسبقاً أو فشل الإنشاء — سيتم المتابعة"

# =====================================================
# 5. رفع الكود على GitHub
# =====================================================
echo ""
info "جاري رفع الكود على GitHub..."

cd "$(dirname "$0")"

# إعداد Git
git init 2>/dev/null || true
git config user.email "deploy@waitreward.app"
git config user.name "$GITHUB_USER"

# ربط الـ remote
git remote remove origin 2>/dev/null || true
git remote add origin "https://${GITHUB_TOKEN}@github.com/${GITHUB_USER}/${REPO_NAME}.git"

# Commit و Push
git add -A
git commit -m "🚀 Initial deploy: WaitReward complete project" 2>/dev/null || true
git branch -M main
git push -u origin main --force

log "تم رفع الكود على GitHub ✅"
echo -e "   🔗 https://github.com/${GITHUB_USER}/${REPO_NAME}"

# =====================================================
# 6. نشر الباك إند على Vercel
# =====================================================
echo ""
info "جاري نشر الباك إند على Vercel..."

cd "$(dirname "$0")/backend"

# إنشاء مشروع Vercel للباك إند
VERCEL_TOKEN_VAR=$VERCEL_TOKEN

vercel --token "$VERCEL_TOKEN_VAR" --yes --name "${REPO_NAME}-api" \
  --env DATABASE_URL="$DATABASE_URL" \
  --env JWT_SECRET="$(openssl rand -hex 32)" \
  --env ANTHROPIC_API_KEY="$ANTHROPIC_API_KEY" \
  --env NODE_ENV=production \
  --prod 2>&1 | tee /tmp/vercel_backend.log

BACKEND_URL=$(grep -o 'https://[^ ]*\.vercel\.app' /tmp/vercel_backend.log | head -1)

if [ -n "$BACKEND_URL" ]; then
  log "تم نشر الباك إند ✅"
  echo -e "   🔗 $BACKEND_URL"
else
  BACKEND_URL="https://${REPO_NAME}-api.vercel.app"
  warn "تحقق من URL الباك إند يدوياً في dashboard.vercel.com"
fi

# =====================================================
# 7. تحديث URL الباك إند في الفرونت إند
# =====================================================
echo ""
info "جاري تحديث رابط API في الفرونت إند..."

cd "$(dirname "$0")/frontend"

# تحديث axios base URL
cat > src/utils/api.js << JSEOF
import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '${BACKEND_URL}/api'
});

api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('wr_token');
  if (token) cfg.headers.Authorization = \`Bearer \${token}\`;
  return cfg;
});

api.interceptors.response.use(
  r => r.data,
  e => Promise.reject(e.response?.data?.error || 'خطأ في الاتصال')
);

export default api;
JSEOF

# إنشاء .env للفرونت إند
echo "REACT_APP_API_URL=${BACKEND_URL}/api" > .env.production

log "تم تحديث رابط الباك إند"

# =====================================================
# 8. نشر الفرونت إند على Vercel
# =====================================================
echo ""
info "جاري بناء ونشر الفرونت إند..."

npm install --silent
npm run build --silent

vercel --token "$VERCEL_TOKEN_VAR" --yes --name "${REPO_NAME}" \
  --env REACT_APP_API_URL="${BACKEND_URL}/api" \
  --prod 2>&1 | tee /tmp/vercel_frontend.log

FRONTEND_URL=$(grep -o 'https://[^ ]*\.vercel\.app' /tmp/vercel_frontend.log | head -1)

if [ -n "$FRONTEND_URL" ]; then
  log "تم نشر الفرونت إند ✅"
else
  FRONTEND_URL="https://${REPO_NAME}.vercel.app"
fi

# =====================================================
# 9. ملخص النتائج
# =====================================================
echo ""
echo -e "${GREEN}╔══════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║          🎉 تم النشر بنجاح!              ║${NC}"
echo -e "${GREEN}╚══════════════════════════════════════════╝${NC}"
echo ""
echo -e "  🌐 الموقع (فرونت إند):  ${BLUE}${FRONTEND_URL}${NC}"
echo -e "  ⚙️  API  (باك إند):     ${BLUE}${BACKEND_URL}${NC}"
echo -e "  🐙 GitHub:             ${BLUE}https://github.com/${GITHUB_USER}/${REPO_NAME}${NC}"
echo ""
echo -e "${YELLOW}  للتجربة:${NC}"
echo -e "  مندوب: هاتف ${GREEN}0501111111${NC}"
echo -e "  مطعم:  هاتف ${GREEN}0122345678${NC}"
echo ""
echo -e "${YELLOW}  ⚠️  تذكر: ارفع database/schema.sql على Supabase SQL Editor${NC}"
echo -e "     إن لم يتم تلقائياً"
echo ""
