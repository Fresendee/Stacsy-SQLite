import re

# Template base para páginas com i18n
def create_i18n_page(page_type):
    """
    Cria versão unificada da página com sistema i18n
    page_type: 'sobre', 'revendedor', 'contact'
    """
    
    if page_type == 'sobre':
        return '''<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title data-i18n="about.title">Sobre Nós - Stacsy</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            background: #0a0a0a;
            color: #e0e0e0;
            line-height: 1.6;
        }

        header {
            background: #0a0a0a;
            border-bottom: 1px solid #1a1a2e;
            padding: 1rem 2rem;
            display: flex;
            justify-content: space-between;
            align-items: center;
            position: sticky;
            top: 0;
            z-index: 100;
        }

        .logo {
            font-size: 1.5rem;
            font-weight: bold;
            display: flex;
            align-items: center;
            gap: 0.5rem;
            color: #e0e0e0;
            text-decoration: none;
        }

        .logo-text {
            background: linear-gradient(90deg, #ff6b6b 0%, #ff6b6b 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
        }

        .logo-icon {
            background: linear-gradient(135deg, #00ff88, #00ccff);
            width: 30px;
            height: 30px;
            border-radius: 6px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: bold;
            color: #0a0a0a;
            font-size: 0.9rem;
        }

        .language-selector {
            display: flex;
            gap: 0.5rem;
            border: 1px solid #2a2a3e;
            border-radius: 6px;
            padding: 0.25rem;
        }

        .lang-btn {
            padding: 0.25rem 0.5rem;
            background: transparent;
            border: none;
            color: #e0e0e0;
            font-size: 0.9rem;
            font-weight: 500;
            border-radius: 4px;
            transition: background 0.3s ease, color 0.3s ease;
            cursor: pointer;
        }

        .lang-btn:hover {
            background: #2a2a3e;
        }

        .lang-btn.active-lang {
            background: #5b6fff;
            color: white;
        }

        .header-right {
            display: flex;
            gap: 1rem;
            align-items: center;
            flex-wrap: wrap;
        }

        .btn {
            padding: 0.5rem 1rem;
            border: none;
            border-radius: 6px;
            cursor: pointer;
            font-size: 0.9rem;
            transition: all 0.3s ease;
            font-weight: 600;
            text-decoration: none;
            display: inline-block;
            letter-spacing: 0.5px;
        }

        .btn-nav {
            background: transparent;
            border: 2px solid #2a2a3e;
            color: #e0e0e0;
        }

        .btn-nav:hover {
            border-color: #5b6fff;
            background: rgba(91, 111, 255, 0.1);
        }

        .btn-primary {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
        }

        .btn-primary:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 25px rgba(102, 126, 234, 0.5);
        }

        .container {
            max-width: 1200px;
            margin: 0 auto;
            padding: 4rem 2rem;
        }

        .hero-section {
            text-align: center;
            padding: 3rem 0;
            margin-bottom: 3rem;
        }

        .hero-section h1 {
            font-size: 3rem;
            margin-bottom: 1rem;
            background: linear-gradient(90deg, #5b6fff, #ff6b6b);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
        }

        .hero-section p {
            font-size: 1.2rem;
            color: #a0a0a0;
            max-width: 700px;
            margin: 0 auto;
        }

        .content-section {
            background: #1a1a2e;
            border-radius: 12px;
            padding: 3rem;
            margin-bottom: 2rem;
            border: 1px solid #2a2a3e;
        }

        .content-section h2 {
            color: #5b6fff;
            font-size: 2rem;
            margin-bottom: 1.5rem;
        }

        .content-section p {
            color: #b0b0b0;
            font-size: 1.1rem;
            margin-bottom: 1.5rem;
            line-height: 1.8;
        }

        .values-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
            gap: 2rem;
            margin-top: 3rem;
        }

        .value-card {
            background: #0a0a0a;
            padding: 2rem;
            border-radius: 12px;
            border: 1px solid #2a2a3e;
            transition: all 0.3s ease;
        }

        .value-card:hover {
            transform: translateY(-5px);
            border-color: #5b6fff;
            box-shadow: 0 8px 24px rgba(91, 111, 255, 0.2);
        }

        .value-icon {
            font-size: 3rem;
            margin-bottom: 1rem;
        }

        .value-card h3 {
            color: #ffffff;
            font-size: 1.3rem;
            margin-bottom: 1rem;
        }

        .value-card p {
            color: #a0a0a0;
            font-size: 1rem;
            line-height: 1.6;
        }

        .stats-section {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 2rem;
            margin: 3rem 0;
        }

        .stat-card {
            text-align: center;
            padding: 2rem;
            background: linear-gradient(135deg, #1a1a2e, #2a2a3e);
            border-radius: 12px;
        }

        .stat-number {
            font-size: 3rem;
            font-weight: bold;
            color: #00ff88;
            margin-bottom: 0.5rem;
        }

        .stat-label {
            color: #a0a0a0;
            font-size: 1rem;
        }

        @media (max-width: 768px) {
            .hero-section h1 {
                font-size: 2rem;
            }

            .content-section {
                padding: 2rem;
            }

            .header-right {
                gap: 0.5rem;
            }

            .btn {
                font-size: 0.8rem;
                padding: 0.4rem 0.8rem;
            }
        }
    </style>
    <script src="i18n.js"></script>
</head>
<body>
    <header>
        <a href="index.html" class="logo">
            <div class="logo-icon">S</div>
            <span class="logo-text">Stacsy</span>
        </a>
        <div class="header-right">
            <div class="language-selector">
                <button onclick="changeLanguage('pt')" class="lang-btn" id="lang-pt">PT</button>
                <button onclick="changeLanguage('en')" class="lang-btn" id="lang-en">EN</button>
            </div>
            <a href="index.html" class="btn btn-nav" data-i18n="nav.home">Início</a>
            <a href="sobre.html" class="btn btn-nav" data-i18n="nav.about">Sobre Nós</a>
            <a href="revendedor.html" class="btn btn-nav" data-i18n="nav.reseller">Seja um Revendedor</a>
            <a href="contact.html" class="btn btn-nav" data-i18n="nav.contact">Contato</a>
            <a href="login.html" class="btn btn-primary" data-i18n="nav.login">Login / Criar Conta</a>
        </div>
    </header>

    <div class="container">
        <div class="hero-section">
            <h1 data-i18n="about.title">Sobre a Stacsy</h1>
            <p data-i18n="about.subtitle">Democratizando o acesso a serviços premium com preços acessíveis e qualidade garantida</p>
        </div>

        <div class="content-section">
            <h2 data-i18n="about.who.title">Quem Somos</h2>
            <p data-i18n="about.who.p1">
                A Stacsy é uma plataforma inovadora que revoluciona a forma como as pessoas acessam serviços premium de streaming, 
                produtividade e entretenimento. Fundada com a missão de tornar o acesso a tecnologia mais democrático, oferecemos 
                assinaturas de serviços populares como Netflix, Spotify, ChatGPT, Disney+ e muito mais por preços que cabem no 
                bolso de todos.
            </p>
            <p data-i18n="about.who.p2">
                Nossa equipe é composta por profissionais apaixonados por tecnologia e comprometidos em proporcionar a melhor 
                experiência para nossos clientes. Trabalhamos incansavelmente para garantir que cada assinatura seja entregue 
                rapidamente, funcione perfeitamente e tenha o suporte necessário quando você precisar.
            </p>
            <p data-i18n="about.who.p3">
                Com milhares de clientes satisfeitos em todo o Brasil, nos tornamos referência em marketplace de assinaturas 
                premium, sempre priorizando a segurança, confiabilidade e satisfação de quem confia em nossos serviços.
            </p>
        </div>

        <div class="stats-section">
            <div class="stat-card">
                <div class="stat-number">50K+</div>
                <div class="stat-label" data-i18n="about.stats.clients">Clientes Satisfeitos</div>
            </div>
            <div class="stat-card">
                <div class="stat-number">36+</div>
                <div class="stat-label" data-i18n="about.stats.services">Serviços Disponíveis</div>
            </div>
            <div class="stat-card">
                <div class="stat-number">24/7</div>
                <div class="stat-label" data-i18n="about.stats.support">Suporte 24/7</div>
            </div>
            <div class="stat-card">
                <div class="stat-number">⚡</div>
                <div class="stat-label" data-i18n="about.stats.delivery">Entrega Instantânea</div>
            </div>
        </div>

        <div class="content-section">
            <h2 data-i18n="about.values.title">Nossos Valores</h2>
            <div class="values-grid">
                <div class="value-card">
                    <div class="value-icon">🔍</div>
                    <h3 data-i18n="about.values.transparency.title">Transparência</h3>
                    <p data-i18n="about.values.transparency.text">Mantemos comunicação clara e honesta com nossos clientes sobre nossos serviços, preços e políticas.</p>
                </div>
                <div class="value-card">
                    <div class="value-icon">⭐</div>
                    <h3 data-i18n="about.values.quality.title">Qualidade</h3>
                    <p data-i18n="about.values.quality.text">Garantimos que todas as assinaturas funcionem perfeitamente e atendam às expectativas dos nossos clientes.</p>
                </div>
                <div class="value-card">
                    <div class="value-icon">🔒</div>
                    <h3 data-i18n="about.values.security.title">Segurança</h3>
                    <p data-i18n="about.values.security.text">Protegemos os dados e transações dos nossos clientes com os mais altos padrões de segurança digital.</p>
                </div>
                <div class="value-card">
                    <div class="value-icon">🎧</div>
                    <h3 data-i18n="about.values.support.title">Suporte</h3>
                    <p data-i18n="about.values.support.text">Oferecemos atendimento rápido e eficiente para resolver qualquer dúvida ou problema dos nossos clientes.</p>
                </div>
            </div>
        </div>

        <div class="content-section">
            <h2 data-i18n="about.mission.title">Nossa Missão</h2>
            <p data-i18n="about.mission.text">
                Tornar o acesso a serviços premium de qualidade acessível para todos os brasileiros, eliminando barreiras 
                financeiras e oferecendo uma experiência de compra segura, rápida e confiável.
            </p>
        </div>

        <div class="content-section">
            <h2 data-i18n="about.vision.title">Nossa Visão</h2>
            <p data-i18n="about.vision.text">
                Ser a maior e mais confiável plataforma de assinaturas premium da América Latina, reconhecida pela excelência 
                no atendimento, segurança nas transações e compromisso com a satisfação dos clientes.
            </p>
        </div>

        <div style="text-align: center; margin-top: 3rem;">
            <a href="index.html" class="btn btn-primary" style="font-size: 1.1rem; padding: 1rem 2rem;">
                Explorar Assinaturas
            </a>
        </div>
    </div>
</body>
</html>'''
    
    return ""

# Gerar e salvar página sobre.html
content = create_i18n_page('sobre')
with open('/home/ubuntu/stacsy_project_updated/public/sobre.html', 'w', encoding='utf-8') as f:
    f.write(content)

print("✓ Página sobre.html convertida para i18n")
