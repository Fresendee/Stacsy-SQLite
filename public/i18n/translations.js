// Sistema de Internacionalização - Stacsy
const translations = {
  pt: {
    // Header
    'header.about': 'Sobre Nós',
    'header.reseller': 'Seja um Revendedor',
    'header.contact': 'Contato',
    'header.login': 'Login / Criar Conta',
    'header.hello': 'Olá',
    
    // Hero Section
    'hero.title.premium': 'Assinaturas',
    'hero.title.subscriptions': 'Premium',
    'hero.title.prices': 'com Preços Incríveis',
    'hero.subtitle': 'Acesso a serviços premium por uma fração do preço. Netflix, Spotify, ChatGPT e muito mais.',
    
    // Search Section
    'search.placeholder': 'Buscar por nome ou descrição...',
    
    // Categories
    'category.all': 'Todas',
    'category.streaming': 'Streaming',
    'category.music': 'Música',
    'category.ai': 'IA',
    'category.education': 'Educação',
    'category.productivity': 'Produtividade',
    'category.design': 'Design',
    'category.cloud': 'Cloud',
    'category.gaming': 'Gaming',
    
    // Products
    'products.count': 'assinaturas encontradas',
    'products.loading': 'Carregando produtos...',
    'products.sold': 'vendidos',
    'products.perMonth': 'por mês',
    'products.buy': 'Comprar',
    'products.addToCart': 'Adicionar ao Carrinho',
    
    // Cart
    'cart.title': 'Carrinho de Compras',
    'cart.empty': 'Seu carrinho está vazio',
    'cart.total': 'Total',
    'cart.checkout': 'Finalizar Compra',
    'cart.continueShopping': 'Continuar Comprando',
    'cart.remove': 'Remover',
    'cart.month': 'mês',
    
    // Footer
    'footer.about': 'Sobre',
    'footer.aboutText': 'Oferecemos acesso a serviços premium com os melhores preços do mercado.',
    'footer.links': 'Links Rápidos',
    'footer.terms': 'Termos de Uso',
    'footer.privacy': 'Política de Privacidade',
    'footer.faq': 'FAQ',
    'footer.contact': 'Contato',
    'footer.contactText': 'Entre em contato conosco',
    'footer.email': 'Email',
    'footer.whatsapp': 'WhatsApp',
    'footer.rights': 'Todos os direitos reservados.',
    
    // Messages
    'message.addedToCart': 'Produto adicionado ao carrinho!',
    'message.loginRequired': 'Faça login para finalizar a compra',
    'message.error': 'Erro ao carregar produtos',
  },
  
  en: {
    // Header
    'header.about': 'About Us',
    'header.reseller': 'Become a Reseller',
    'header.contact': 'Contact',
    'header.login': 'Login / Sign Up',
    'header.hello': 'Hello',
    
    // Hero Section
    'hero.title.premium': 'Premium',
    'hero.title.subscriptions': 'Subscriptions',
    'hero.title.prices': 'at Amazing Prices',
    'hero.subtitle': 'Access premium services for a fraction of the price. Netflix, Spotify, ChatGPT and much more.',
    
    // Search Section
    'search.placeholder': 'Search by name or description...',
    
    // Categories
    'category.all': 'All',
    'category.streaming': 'Streaming',
    'category.music': 'Music',
    'category.ai': 'AI',
    'category.education': 'Education',
    'category.productivity': 'Productivity',
    'category.design': 'Design',
    'category.cloud': 'Cloud',
    'category.gaming': 'Gaming',
    
    // Products
    'products.count': 'subscriptions found',
    'products.loading': 'Loading products...',
    'products.sold': 'sold',
    'products.perMonth': 'per month',
    'products.buy': 'Buy',
    'products.addToCart': 'Add to Cart',
    
    // Cart
    'cart.title': 'Shopping Cart',
    'cart.empty': 'Your cart is empty',
    'cart.total': 'Total',
    'cart.checkout': 'Checkout',
    'cart.continueShopping': 'Continue Shopping',
    'cart.remove': 'Remove',
    'cart.month': 'month',
    
    // Footer
    'footer.about': 'About',
    'footer.aboutText': 'We offer access to premium services at the best market prices.',
    'footer.links': 'Quick Links',
    'footer.terms': 'Terms of Use',
    'footer.privacy': 'Privacy Policy',
    'footer.faq': 'FAQ',
    'footer.contact': 'Contact',
    'footer.contactText': 'Get in touch with us',
    'footer.email': 'Email',
    'footer.whatsapp': 'WhatsApp',
    'footer.rights': 'All rights reserved.',
    
    // Messages
    'message.addedToCart': 'Product added to cart!',
    'message.loginRequired': 'Please login to checkout',
    'message.error': 'Error loading products',
  }
};

// Função para obter tradução
function t(key, lang = null) {
  const currentLang = lang || getCurrentLanguage();
  return translations[currentLang]?.[key] || translations['pt'][key] || key;
}

// Função para obter idioma atual
function getCurrentLanguage() {
  return localStorage.getItem('language') || 'pt';
}

// Função para definir idioma
function setLanguage(lang) {
  localStorage.setItem('language', lang);
  document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
}

// Exportar para uso global
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { translations, t, getCurrentLanguage, setLanguage };
}
