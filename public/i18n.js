// Sistema de Internacionalização para Stacsy
const translations = {
  pt: {
    // Header
    'nav.home': 'Início',
    'nav.about': 'Sobre Nós',
    'nav.reseller': 'Seja um Revendedor',
    'nav.contact': 'Contato',
    'nav.login': 'Login / Criar Conta',
    
    // Página Sobre
    'about.title': 'Sobre a Stacsy',
    'about.subtitle': 'Democratizando o acesso a serviços premium com preços acessíveis e qualidade garantida',
    'about.who.title': 'Quem Somos',
    'about.who.p1': 'A Stacsy é uma plataforma inovadora que revoluciona a forma como as pessoas acessam serviços premium de streaming, produtividade e entretenimento. Fundada com a missão de tornar o acesso a tecnologia mais democrático, oferecemos assinaturas de serviços populares como Netflix, Spotify, ChatGPT, Disney+ e muito mais por preços que cabem no bolso de todos.',
    'about.who.p2': 'Nossa equipe é composta por profissionais apaixonados por tecnologia e comprometidos em proporcionar a melhor experiência para nossos clientes. Trabalhamos incansavelmente para garantir que cada assinatura seja entregue rapidamente, funcione perfeitamente e tenha o suporte necessário quando você precisar.',
    'about.who.p3': 'Com milhares de clientes satisfeitos em todo o Brasil, nos tornamos referência em marketplace de assinaturas premium, sempre priorizando a segurança, confiabilidade e satisfação de quem confia em nossos serviços.',
    'about.mission.title': 'Nossa Missão',
    'about.mission.text': 'Tornar o acesso a serviços premium de qualidade acessível para todos os brasileiros, eliminando barreiras financeiras e oferecendo uma experiência de compra segura, rápida e confiável.',
    'about.vision.title': 'Nossa Visão',
    'about.vision.text': 'Ser a maior e mais confiável plataforma de assinaturas premium da América Latina, reconhecida pela excelência no atendimento, segurança nas transações e compromisso com a satisfação dos clientes.',
    'about.values.title': 'Nossos Valores',
    'about.values.transparency.title': 'Transparência',
    'about.values.transparency.text': 'Mantemos comunicação clara e honesta com nossos clientes sobre nossos serviços, preços e políticas.',
    'about.values.quality.title': 'Qualidade',
    'about.values.quality.text': 'Garantimos que todas as assinaturas funcionem perfeitamente e atendam às expectativas dos nossos clientes.',
    'about.values.security.title': 'Segurança',
    'about.values.security.text': 'Protegemos os dados e transações dos nossos clientes com os mais altos padrões de segurança digital.',
    'about.values.support.title': 'Suporte',
    'about.values.support.text': 'Oferecemos atendimento rápido e eficiente para resolver qualquer dúvida ou problema dos nossos clientes.',
    'about.stats.clients': 'Clientes Satisfeitos',
    'about.stats.services': 'Serviços Disponíveis',
    'about.stats.support': 'Suporte 24/7',
    'about.stats.delivery': 'Entrega Instantânea',
    
    // Página Revendedor
    'reseller.title': 'Seja um Revendedor Stacsy',
    'reseller.subtitle': 'Ganhe dinheiro revendendo assinaturas premium com suporte completo e preços competitivos',
    'reseller.why.title': 'Por que ser um Revendedor?',
    'reseller.why.p1': 'O programa de revendedores da Stacsy oferece uma oportunidade única de negócio no mercado de assinaturas premium. Com investimento mínimo e suporte completo, você pode começar a lucrar rapidamente revendendo serviços de alta demanda como Netflix, Spotify, ChatGPT e muito mais.',
    'reseller.why.p2': 'Fornecemos toda a infraestrutura necessária: sistema automatizado de entrega, painel administrativo completo, suporte técnico dedicado e preços especiais para revendedores. Você foca apenas em vender e nós cuidamos de todo o resto.',
    'reseller.benefits.title': 'Benefícios Exclusivos',
    'reseller.benefits.prices.title': 'Preços Especiais',
    'reseller.benefits.prices.text': 'Acesso a preços exclusivos para revendedores com margens competitivas.',
    'reseller.benefits.automation.title': 'Entrega Automática',
    'reseller.benefits.automation.text': 'Sistema automatizado que entrega as assinaturas instantaneamente aos seus clientes.',
    'reseller.benefits.panel.title': 'Painel Administrativo',
    'reseller.benefits.panel.text': 'Gerencie todas as suas vendas e clientes em um painel completo e intuitivo.',
    'reseller.benefits.support.title': 'Suporte Dedicado',
    'reseller.benefits.support.text': 'Equipe especializada disponível para ajudar você e seus clientes.',
    'reseller.benefits.training.title': 'Treinamento Completo',
    'reseller.benefits.training.text': 'Materiais e orientações para você começar a vender com sucesso.',
    'reseller.benefits.marketing.title': 'Material de Marketing',
    'reseller.benefits.marketing.text': 'Artes, templates e conteúdo pronto para suas campanhas.',
    'reseller.how.title': 'Como Funciona',
    'reseller.how.step1.title': 'Cadastre-se',
    'reseller.how.step1.text': 'Preencha o formulário e aguarde a aprovação do seu cadastro.',
    'reseller.how.step2.title': 'Receba Acesso',
    'reseller.how.step2.text': 'Após aprovação, você receberá acesso ao painel de revendedor.',
    'reseller.how.step3.title': 'Comece a Vender',
    'reseller.how.step3.text': 'Divulgue seus serviços e comece a lucrar imediatamente.',
    'reseller.form.title': 'Formulário de Cadastro',
    'reseller.form.name': 'Nome Completo',
    'reseller.form.email': 'E-mail',
    'reseller.form.phone': 'Telefone/WhatsApp',
    'reseller.form.experience': 'Experiência com Vendas',
    'reseller.form.experience.none': 'Nenhuma',
    'reseller.form.experience.basic': 'Básica',
    'reseller.form.experience.intermediate': 'Intermediária',
    'reseller.form.experience.advanced': 'Avançada',
    'reseller.form.why': 'Por que quer ser revendedor?',
    'reseller.form.submit': 'Enviar Cadastro',
    
    // Página Contato
    'contact.title': 'Entre em Contato',
    'contact.subtitle': 'Estamos aqui para ajudar! Escolha o melhor canal para falar conosco',
    'contact.channels.title': 'Canais de Atendimento',
    'contact.channels.whatsapp.title': 'WhatsApp',
    'contact.channels.whatsapp.text': 'Atendimento rápido e direto pelo WhatsApp',
    'contact.channels.whatsapp.button': 'Abrir WhatsApp',
    'contact.channels.email.title': 'E-mail',
    'contact.channels.email.text': 'Envie sua mensagem para',
    'contact.channels.email.button': 'Enviar E-mail',
    'contact.channels.telegram.title': 'Telegram',
    'contact.channels.telegram.text': 'Suporte via Telegram',
    'contact.channels.telegram.button': 'Abrir Telegram',
    'contact.form.title': 'Formulário de Contato',
    'contact.form.name': 'Nome',
    'contact.form.email': 'E-mail',
    'contact.form.subject': 'Assunto',
    'contact.form.message': 'Mensagem',
    'contact.form.submit': 'Enviar Mensagem',
    'contact.hours.title': 'Horário de Atendimento',
    'contact.hours.weekdays': 'Segunda a Sexta: 9h às 18h',
    'contact.hours.saturday': 'Sábado: 9h às 13h',
    'contact.hours.sunday': 'Domingo: Fechado',
    'contact.hours.note': 'Atendimento automático 24/7 via WhatsApp'
  },
  
  en: {
    // Header
    'nav.home': 'Home',
    'nav.about': 'About Us',
    'nav.reseller': 'Become a Reseller',
    'nav.contact': 'Contact',
    'nav.login': 'Login / Sign Up',
    
    // About Page
    'about.title': 'About Stacsy',
    'about.subtitle': 'Democratizing access to premium services with affordable prices and guaranteed quality',
    'about.who.title': 'Who We Are',
    'about.who.p1': 'Stacsy is an innovative platform that revolutionizes the way people access premium streaming, productivity, and entertainment services. Founded with the mission of making technology access more democratic, we offer subscriptions to popular services like Netflix, Spotify, ChatGPT, Disney+ and much more at prices that fit everyone\'s budget.',
    'about.who.p2': 'Our team is composed of professionals passionate about technology and committed to providing the best experience for our customers. We work tirelessly to ensure that each subscription is delivered quickly, works perfectly, and has the necessary support when you need it.',
    'about.who.p3': 'With thousands of satisfied customers throughout Brazil, we have become a reference in the premium subscription marketplace, always prioritizing the security, reliability, and satisfaction of those who trust our services.',
    'about.mission.title': 'Our Mission',
    'about.mission.text': 'To make access to quality premium services accessible to all Brazilians, eliminating financial barriers and offering a secure, fast, and reliable shopping experience.',
    'about.vision.title': 'Our Vision',
    'about.vision.text': 'To be the largest and most reliable premium subscription platform in Latin America, recognized for excellence in service, transaction security, and commitment to customer satisfaction.',
    'about.values.title': 'Our Values',
    'about.values.transparency.title': 'Transparency',
    'about.values.transparency.text': 'We maintain clear and honest communication with our customers about our services, prices, and policies.',
    'about.values.quality.title': 'Quality',
    'about.values.quality.text': 'We ensure that all subscriptions work perfectly and meet our customers\' expectations.',
    'about.values.security.title': 'Security',
    'about.values.security.text': 'We protect our customers\' data and transactions with the highest digital security standards.',
    'about.values.support.title': 'Support',
    'about.values.support.text': 'We offer fast and efficient service to resolve any questions or problems from our customers.',
    'about.stats.clients': 'Satisfied Customers',
    'about.stats.services': 'Available Services',
    'about.stats.support': '24/7 Support',
    'about.stats.delivery': 'Instant Delivery',
    
    // Reseller Page
    'reseller.title': 'Become a Stacsy Reseller',
    'reseller.subtitle': 'Earn money reselling premium subscriptions with full support and competitive prices',
    'reseller.why.title': 'Why Become a Reseller?',
    'reseller.why.p1': 'Stacsy\'s reseller program offers a unique business opportunity in the premium subscription market. With minimal investment and full support, you can start profiting quickly by reselling high-demand services like Netflix, Spotify, ChatGPT, and more.',
    'reseller.why.p2': 'We provide all the necessary infrastructure: automated delivery system, complete administrative panel, dedicated technical support, and special prices for resellers. You just focus on selling and we take care of everything else.',
    'reseller.benefits.title': 'Exclusive Benefits',
    'reseller.benefits.prices.title': 'Special Prices',
    'reseller.benefits.prices.text': 'Access to exclusive reseller prices with competitive margins.',
    'reseller.benefits.automation.title': 'Automatic Delivery',
    'reseller.benefits.automation.text': 'Automated system that instantly delivers subscriptions to your customers.',
    'reseller.benefits.panel.title': 'Admin Panel',
    'reseller.benefits.panel.text': 'Manage all your sales and customers in a complete and intuitive panel.',
    'reseller.benefits.support.title': 'Dedicated Support',
    'reseller.benefits.support.text': 'Specialized team available to help you and your customers.',
    'reseller.benefits.training.title': 'Complete Training',
    'reseller.benefits.training.text': 'Materials and guidance to help you start selling successfully.',
    'reseller.benefits.marketing.title': 'Marketing Materials',
    'reseller.benefits.marketing.text': 'Graphics, templates, and ready-made content for your campaigns.',
    'reseller.how.title': 'How It Works',
    'reseller.how.step1.title': 'Sign Up',
    'reseller.how.step1.text': 'Fill out the form and wait for your registration approval.',
    'reseller.how.step2.title': 'Get Access',
    'reseller.how.step2.text': 'After approval, you will receive access to the reseller panel.',
    'reseller.how.step3.title': 'Start Selling',
    'reseller.how.step3.text': 'Promote your services and start profiting immediately.',
    'reseller.form.title': 'Registration Form',
    'reseller.form.name': 'Full Name',
    'reseller.form.email': 'Email',
    'reseller.form.phone': 'Phone/WhatsApp',
    'reseller.form.experience': 'Sales Experience',
    'reseller.form.experience.none': 'None',
    'reseller.form.experience.basic': 'Basic',
    'reseller.form.experience.intermediate': 'Intermediate',
    'reseller.form.experience.advanced': 'Advanced',
    'reseller.form.why': 'Why do you want to be a reseller?',
    'reseller.form.submit': 'Submit Registration',
    
    // Contact Page
    'contact.title': 'Get in Touch',
    'contact.subtitle': 'We\'re here to help! Choose the best channel to reach us',
    'contact.channels.title': 'Contact Channels',
    'contact.channels.whatsapp.title': 'WhatsApp',
    'contact.channels.whatsapp.text': 'Fast and direct support via WhatsApp',
    'contact.channels.whatsapp.button': 'Open WhatsApp',
    'contact.channels.email.title': 'Email',
    'contact.channels.email.text': 'Send your message to',
    'contact.channels.email.button': 'Send Email',
    'contact.channels.telegram.title': 'Telegram',
    'contact.channels.telegram.text': 'Support via Telegram',
    'contact.channels.telegram.button': 'Open Telegram',
    'contact.form.title': 'Contact Form',
    'contact.form.name': 'Name',
    'contact.form.email': 'Email',
    'contact.form.subject': 'Subject',
    'contact.form.message': 'Message',
    'contact.form.submit': 'Send Message',
    'contact.hours.title': 'Business Hours',
    'contact.hours.weekdays': 'Monday to Friday: 9am to 6pm',
    'contact.hours.saturday': 'Saturday: 9am to 1pm',
    'contact.hours.sunday': 'Sunday: Closed',
    'contact.hours.note': '24/7 automated support via WhatsApp'
  }
};

// Função para obter idioma atual
function getCurrentLanguage() {
  return localStorage.getItem('language') || 'pt';
}

// Função para definir idioma
function setLanguage(lang) {
  localStorage.setItem('language', lang);
  updatePageLanguage();
  updateLanguageButtons();
}

// Função para traduzir texto
function t(key) {
  const lang = getCurrentLanguage();
  return translations[lang][key] || key;
}

// Função para atualizar idioma da página
function updatePageLanguage() {
  const lang = getCurrentLanguage();
  document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
  
  // Atualizar todos os elementos com data-i18n
  document.querySelectorAll('[data-i18n]').forEach(element => {
    const key = element.getAttribute('data-i18n');
    const translation = t(key);
    
    if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') {
      element.placeholder = translation;
    } else {
      element.textContent = translation;
    }
  });
}

// Função para atualizar botões de idioma
function updateLanguageButtons() {
  const lang = getCurrentLanguage();
  
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.classList.remove('active-lang');
  });
  
  const activeBtn = document.getElementById(`lang-${lang}`);
  if (activeBtn) {
    activeBtn.classList.add('active-lang');
  }
}

// Função para mudar idioma
function changeLanguage(lang) {
  setLanguage(lang);
}

// Inicializar ao carregar página
document.addEventListener('DOMContentLoaded', () => {
  updatePageLanguage();
  updateLanguageButtons();
});
