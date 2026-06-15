# Deploy em produção — BebidaJá

Guia passo a passo para publicar o sistema em **Ubuntu** com **Nginx**, **PHP-FPM**, **MySQL**, **Redis**, **Certbot (Let's Encrypt)** e serviços em segundo plano.

## Arquitetura

| Serviço | Domínio (exemplo) | Processo |
|--------|-------------------|----------|
| Loja + Admin + Entregador (Next.js) | `https://bebidasja.com.br` | `next start` (porta 3000) |
| API (Laravel) | `https://api.bebidasja.com.br` | Nginx → PHP-FPM |
| WebSocket (Laravel Reverb) | `wss://bebidasja.com.br/app` | Nginx proxy → Reverb (porta 8080) |
| Fila de jobs | — | `php artisan queue:work` (Supervisor) |

Repositórios:

- **Frontend:** `delivery_frontend` (este projeto)
- **API:** `delivery_api` (Laravel 13, PHP 8.3+)

---

## 1. Pré-requisitos

### DNS

Aponte os registros **A** (ou **AAAA** se usar IPv6) para o IP do servidor:

```
bebidasja.com.br       → IP_DO_SERVIDOR
www.bebidasja.com.br   → IP_DO_SERVIDOR
api.bebidasja.com.br   → IP_DO_SERVIDOR
```

### Servidor

- Ubuntu 22.04 ou 24.04 LTS
- Mínimo recomendado: 2 vCPU, 2 GB RAM, 20 GB disco
- Acesso SSH com usuário `sudo`

---

## 2. Preparar o servidor

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y curl git unzip ufw
```

### Firewall

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
sudo ufw status
```

### Usuário de deploy (opcional, recomendado)

```bash
sudo adduser deploy
sudo usermod -aG www-data deploy
sudo mkdir -p /var/www/bebidaja
sudo chown deploy:www-data /var/www/bebidaja
```

Faça login como `deploy` nos próximos passos (ou adapte os caminhos).

---

## 3. Instalar dependências

### Node.js 20 LTS

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node -v   # v20.x
npm -v
```

### PM2 (gerenciar o Next.js)

```bash
sudo npm install -g pm2
```

### PHP 8.3 + extensões

```bash
sudo apt install -y \
  nginx \
  mysql-server \
  redis-server \
  php8.3-fpm php8.3-cli php8.3-mysql php8.3-redis php8.3-mbstring \
  php8.3-xml php8.3-curl php8.3-zip php8.3-bcmath php8.3-intl php8.3-gd
```

### Composer

```bash
cd ~
curl -sS https://getcomposer.org/installer | php
sudo mv composer.phar /usr/local/bin/composer
composer -V
```

### Certbot

```bash
sudo apt install -y certbot python3-certbot-nginx
```

---

## 4. Banco de dados

```bash
sudo mysql_secure_installation
```

```sql
sudo mysql

CREATE DATABASE delivery CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'delivery'@'localhost' IDENTIFIED BY 'SENHA_FORTE_AQUI';
GRANT ALL PRIVILEGES ON delivery.* TO 'delivery'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

---

## 5. Clonar e configurar a API

```bash
cd /var/www/bebidaja
git clone SEU_REPOSITORIO delivery_api.git delivery_api
cd delivery_api
```

### Arquivo `.env` de produção

```bash
cp .env.example .env
nano .env
```

Exemplo (ajuste domínios e senhas):

```env
APP_NAME=BebidaJa
APP_ENV=production
APP_KEY=                    # gerado no passo abaixo
APP_DEBUG=false
APP_URL=https://api.bebidasja.com.br

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=delivery
DB_USERNAME=delivery
DB_PASSWORD=SENHA_FORTE_AQUI

CACHE_STORE=redis
QUEUE_CONNECTION=redis
SESSION_DRIVER=database

REDIS_HOST=127.0.0.1
REDIS_PORT=6379

BROADCAST_CONNECTION=reverb

REVERB_APP_ID=delivery
REVERB_APP_KEY=GERE_UMA_CHAVE_LONGA
REVERB_APP_SECRET=GERE_OUTRO_SECRET_LONGO
REVERB_HOST=127.0.0.1
REVERB_PORT=8080
REVERB_SCHEME=http

FRONTEND_URL=https://bebidasja.com.br
SANCTUM_STATEFUL_DOMAINS=bebidasja.com.br,www.bebidasja.com.br

MAIL_MAILER=smtp
MAIL_HOST=smtp.seudominio.com
MAIL_PORT=587
MAIL_USERNAME=contato@bebidasja.com.br
MAIL_PASSWORD=senha_do_email
MAIL_ENCRYPTION=tls
MAIL_FROM_ADDRESS=contato@bebidasja.com.br
MAIL_FROM_NAME="${APP_NAME}"
```

Gerar chaves:

```bash
composer install --no-dev --optimize-autoloader
php artisan key:generate
php artisan migrate --force
# Opcional: dados iniciais (admin, categorias, etc.)
# php artisan db:seed --force
```

Permissões Laravel:

```bash
sudo chown -R deploy:www-data storage bootstrap/cache
chmod -R ug+rwx storage bootstrap/cache
php artisan config:cache
php artisan route:cache
php artisan view:cache
```

---

## 6. Clonar e configurar o Frontend

```bash
cd /var/www/bebidaja
git clone SEU_REPOSITORIO delivery_frontend.git delivery_frontend
cd delivery_frontend
```

Crie `.env.local` (ou `.env.production` — o Next.js lê `.env.local` em build):

```bash
cp .env.local.example .env.local
nano .env.local
```

```env
NEXT_PUBLIC_API_URL=https://api.bebidasja.com.br/api/v1
NEXT_PUBLIC_FRONTEND_URL=https://bebidasja.com.br
NEXT_PUBLIC_REVERB_APP_KEY=GERE_UMA_CHAVE_LONGA
NEXT_PUBLIC_REVERB_HOST=bebidasja.com.br
NEXT_PUBLIC_REVERB_PORT=443
NEXT_PUBLIC_REVERB_SCHEME=https
```

> **Importante:** `NEXT_PUBLIC_REVERB_APP_KEY` deve ser **igual** a `REVERB_APP_KEY` na API.

Build e start:

```bash
npm ci
npm run build
pm2 start npm --name bebidaja-web -- start
pm2 save
pm2 startup   # siga a instrução exibida (comando sudo)
```

O Next.js sobe na porta **3000** por padrão.

---

## 7. Nginx (HTTP inicial)

Crie dois sites. Primeiro **sem SSL** — o Certbot adiciona HTTPS depois.

### API — `/etc/nginx/sites-available/bebidaja-api`

```nginx
server {
    listen 80;
    server_name api.bebidasja.com.br;

    root /var/www/bebidaja/delivery_api/public;
    index index.php;

    client_max_body_size 20M;

    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location ~ \.php$ {
        include snippets/fastcgi-php.conf;
        fastcgi_pass unix:/run/php/php8.3-fpm.sock;
        fastcgi_param SCRIPT_FILENAME $realpath_root$fastcgi_script_name;
        include fastcgi_params;
    }

    location ~ /\.(?!well-known).* {
        deny all;
    }
}
```

### Frontend + WebSocket — `/etc/nginx/sites-available/bebidaja-web`

```nginx
map $http_upgrade $connection_upgrade {
    default upgrade;
    ''      close;
}

server {
    listen 80;
    server_name bebidasja.com.br www.bebidasja.com.br;

    # Laravel Reverb (WebSocket) — mesmo domínio da loja
    location /app {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Host $http_host;
        proxy_set_header Scheme $scheme;
        proxy_set_header SERVER_PORT $server_port;
        proxy_set_header REMOTE_ADDR $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;
        proxy_read_timeout 60s;
        proxy_send_timeout 60s;
    }

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Ativar sites:

```bash
sudo ln -s /etc/nginx/sites-available/bebidaja-api /etc/nginx/sites-enabled/
sudo ln -s /etc/nginx/sites-available/bebidaja-web /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

---

## 8. SSL com Let's Encrypt (Certbot)

```bash
sudo certbot --nginx \
  -d bebidasja.com.br \
  -d www.bebidasja.com.br \
  -d api.bebidasja.com.br
```

Siga o assistente (e-mail, aceitar termos). O Certbot configura redirecionamento HTTP → HTTPS e renovação automática.

Testar renovação:

```bash
sudo certbot renew --dry-run
```

---

## 9. Serviços em segundo plano (Supervisor)

### Reverb (notificações em tempo real)

```bash
sudo apt install -y supervisor
sudo nano /etc/supervisor/conf.d/bebidaja-reverb.conf
```

```ini
[program:bebidaja-reverb]
process_name=%(program_name)s
command=php /var/www/bebidaja/delivery_api/artisan reverb:start
autostart=true
autorestart=true
user=deploy
redirect_stderr=true
stdout_logfile=/var/www/bebidaja/delivery_api/storage/logs/reverb.log
stopwaitsecs=3600
```

### Fila Redis (e-mails, jobs)

```bash
sudo nano /etc/supervisor/conf.d/bebidaja-queue.conf
```

```ini
[program:bebidaja-queue]
process_name=%(program_name)s_%(process_num)02d
command=php /var/www/bebidaja/delivery_api/artisan queue:work redis --sleep=3 --tries=3 --max-time=3600
autostart=true
autorestart=true
user=deploy
numprocs=1
redirect_stderr=true
stdout_logfile=/var/www/bebidaja/delivery_api/storage/logs/queue.log
stopwaitsecs=3600
```

Aplicar:

```bash
sudo supervisorctl reread
sudo supervisorctl update
sudo supervisorctl status
```

---

## 10. Checklist pós-deploy

| Verificação | Comando / URL |
|-------------|----------------|
| API saudável | `curl -I https://api.bebidasja.com.br/up` |
| Loja abre | `https://bebidasja.com.br` |
| Login admin | `https://bebidasja.com.br/login` |
| WebSocket | Console do navegador sem erro de conexão Reverb |
| E-mail | Cadastro de cliente / convite de entregador |
| PM2 | `pm2 status` |
| Supervisor | `sudo supervisorctl status` |
| Logs API | `tail -f /var/www/bebidaja/delivery_api/storage/logs/laravel.log` |
| Logs Nginx | `sudo tail -f /var/log/nginx/error.log` |

---

## 11. Atualizar em produção

### API

```bash
cd /var/www/bebidaja/delivery_api
git pull
composer install --no-dev --optimize-autoloader
php artisan migrate --force
php artisan config:cache
php artisan route:cache
php artisan view:cache
sudo supervisorctl restart bebidaja-reverb bebidaja-queue:*
```

### Frontend

```bash
cd /var/www/bebidaja/delivery_frontend
git pull
npm ci
npm run build
pm2 restart bebidaja-web
```

> Variáveis `NEXT_PUBLIC_*` são embutidas no build. Se alterá-las, rode `npm run build` de novo.

---

## 12. Segurança e boas práticas

- Mantenha `APP_DEBUG=false` em produção.
- Use senhas fortes para MySQL, Redis (se configurar auth) e chaves Reverb.
- Restrinja SSH por chave e desative login root.
- Configure backup automático do banco (`mysqldump` + cron).
- Monitore disco e memória (`htop`, `df -h`).
- Não commite arquivos `.env` no Git.

---

## 13. Solução de problemas

### 502 Bad Gateway na API

```bash
sudo systemctl status php8.3-fpm
sudo tail -f /var/log/nginx/error.log
```

Verifique `root` apontando para `delivery_api/public`.

### 502 no frontend

```bash
pm2 logs bebidaja-web
pm2 restart bebidaja-web
```

### CORS / login não funciona

- `FRONTEND_URL` na API deve ser `https://bebidasja.com.br` (sem barra final).
- `SANCTUM_STATEFUL_DOMAINS` deve listar o domínio do frontend **sem** `https://`.
- `NEXT_PUBLIC_API_URL` deve usar `https://api...`.

### Notificações em tempo real não chegam

1. Reverb rodando: `sudo supervisorctl status bebidaja-reverb`
2. Nginx com bloco `location /app` no site HTTPS do frontend
3. Frontend com `NEXT_PUBLIC_REVERB_SCHEME=https` e porta `443`
4. Chaves Reverb iguais na API e no frontend

### Certificado SSL não renova

```bash
sudo certbot renew --dry-run
sudo systemctl status certbot.timer
```

### Permissão negada em `storage/`

```bash
cd /var/www/bebidaja/delivery_api
sudo chown -R deploy:www-data storage bootstrap/cache
chmod -R ug+rwx storage bootstrap/cache
```

---

## 14. Variáveis resumidas

| Onde | Variável | Produção (exemplo) |
|------|----------|-------------------|
| API | `APP_URL` | `https://api.bebidasja.com.br` |
| API | `FRONTEND_URL` | `https://bebidasja.com.br` |
| API | `SANCTUM_STATEFUL_DOMAINS` | `bebidasja.com.br,www.bebidasja.com.br` |
| API | `REVERB_APP_KEY` | (chave secreta) |
| Frontend | `NEXT_PUBLIC_API_URL` | `https://api.bebidasja.com.br/api/v1` |
| Frontend | `NEXT_PUBLIC_REVERB_HOST` | `bebidasja.com.br` |
| Frontend | `NEXT_PUBLIC_REVERB_PORT` | `443` |
| Frontend | `NEXT_PUBLIC_REVERB_SCHEME` | `https` |

---

## Referências

- [Nginx](https://nginx.org/en/docs/)
- [Certbot](https://certbot.eff.org/instructions)
- [Laravel Deployment](https://laravel.com/docs/deployment)
- [Laravel Reverb](https://laravel.com/docs/reverb)
- [Next.js Deployment](https://nextjs.org/docs/app/building-your-application/deploying)
