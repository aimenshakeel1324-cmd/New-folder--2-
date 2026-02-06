const API_KEY = '3e0abeeac1f44acea0454a6cad69a9b4';
const API_BASE_URL = 'https://newsapi.org/v2';

let currentPage = 1;
let currentCategory = 'all';
let currentSearchQuery = '';
let totalResults = 0;
const pageSize = 20;

const articlesContainer = document.getElementById('articlesContainer');
const loadingEl = document.getElementById('loading');
const errorEl = document.getElementById('error');
const paginationEl = document.getElementById('pagination');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const pageNumbersEl = document.getElementById('pageNumbers');
const searchInput = document.getElementById('searchInput');
const categoryBtns = document.querySelectorAll('.category-btn');

async function fetchArticles() {
    try {
        showLoading();
        hideError();
        
        let url;
        const params = new URLSearchParams({
            apiKey: API_KEY,
            page: currentPage,
            pageSize: pageSize,
            language: 'en'
        });

        if (currentSearchQuery) {
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);
            const fromDate = yesterday.toISOString().split('T')[0];
            url = `${API_BASE_URL}/everything?${params}&q=${encodeURIComponent(currentSearchQuery)}&from=${fromDate}&sortBy=publishedAt`;
        } else if (currentCategory === 'all') {
            url = `${API_BASE_URL}/everything?${params}&q=breaking OR news OR latest&from=${new Date(Date.now() - 24*60*60*1000).toISOString().split('T')[0]}&sortBy=publishedAt`;
        } else {
            url = `${API_BASE_URL}/top-headlines?${params}&country=us&category=${currentCategory}`;
        }

        const response = await fetch(url);
        const data = await response.json();

        if (data.status === 'error') {
            throw new Error(data.message || 'Failed to fetch articles');
        }

        if (data.status === 'ok') {
            totalResults = data.totalResults;
            displayArticles(data.articles);
            updatePagination();
        }

    } catch (error) {
        showError(error.message);
        console.error('Error fetching articles:', error);
    } finally {
        hideLoading();
    }
}

function displayArticles(articles) {
    if (!articles || articles.length === 0) {
        articlesContainer.innerHTML = `
            <div class="text-center py-20 text-gray-500">
                <p class="text-2xl mb-2">No articles found</p>
                <p>Try a different search or category</p>
            </div>
        `;
        return;
    }

    articlesContainer.innerHTML = articles.map((article, index) => {
        const publishedDate = new Date(article.publishedAt);
        const now = new Date();
        const diffMs = now - publishedDate;
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        const diffMinutes = Math.floor(diffMs / (1000 * 60));
        
        let timeAgo;
        if (diffMinutes < 60) {
            timeAgo = `${diffMinutes} minutes ago`;
        } else if (diffHours < 24) {
            timeAgo = `${diffHours} hours ago`;
        } else {
            timeAgo = publishedDate.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
        }

        return `
            <article class="article-card py-8 fade-in" style="animation-delay: ${index * 0.05}s">
                <div class="flex flex-col md:flex-row gap-6">
                    <div class="md:w-1/3 flex-shrink-0 overflow-hidden">
                        <img 
                            src="${article.urlToImage || 'https://via.placeholder.com/400x300/1a1a1a/666666?text=No+Image'}" 
                            alt="${escapeHtml(article.title)}"
                            class="article-image w-full h-64 object-cover"
                            onerror="this.src='https://via.placeholder.com/400x300/1a1a1a/666666?text=No+Image'"
                        >
                    </div>
                    
                    <div class="md:w-2/3">
                        <h2 class="article-title text-3xl serif-display font-medium mb-3 text-gray-100 leading-tight">
                            ${escapeHtml(article.title)}
                        </h2>
                        
                        <p class="text-gray-500 text-sm mb-4 uppercase tracking-wider">
                            ${timeAgo}
                        </p>
                        
                        <p class="text-gray-300 text-lg mb-4 leading-relaxed">
                            ${escapeHtml(article.description || 'No description available.')}
                        </p>
                        
                        <div class="flex items-center justify-between">
                            <p class="text-gray-500 text-sm">
                                by <span class="text-gray-300 uppercase tracking-wider">${escapeHtml(article.author || article.source.name || 'Unknown Author')}</span>
                            </p>
                            
                            <a 
                                href="${article.url}" 
                                target="_blank" 
                                rel="noopener noreferrer"
                                class="text-red-500 hover:text-red-400 text-sm uppercase tracking-wider font-semibold transition-colors"
                            >
                                Read More →
                            </a>
                        </div>
                    </div>
                </div>
            </article>
        `;
    }).join('');
}

function updatePagination() {
    const totalPages = Math.ceil(totalResults / pageSize);
    
    if (totalPages <= 1) {
        paginationEl.classList.add('hidden');
        return;
    }

    paginationEl.classList.remove('hidden');
    
    prevBtn.disabled = currentPage === 1;
    nextBtn.disabled = currentPage === totalPages;
    
    prevBtn.classList.toggle('opacity-50', currentPage === 1);
    nextBtn.classList.toggle('opacity-50', currentPage === totalPages);
    
    const maxPagesToShow = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxPagesToShow / 2));
    let endPage = Math.min(totalPages, startPage + maxPagesToShow - 1);
    
    if (endPage - startPage < maxPagesToShow - 1) {
        startPage = Math.max(1, endPage - maxPagesToShow + 1);
    }
    
    pageNumbersEl.innerHTML = '';
    for (let i = startPage; i <= endPage; i++) {
        const btn = document.createElement('button');
        btn.className = `pagination-btn px-4 py-2 rounded bg-gray-900 text-gray-300 ${i === currentPage ? 'active' : ''}`;
        btn.textContent = i;
        btn.onclick = () => goToPage(i);
        pageNumbersEl.appendChild(btn);
    }
}

function goToPage(page) {
    currentPage = page;
    fetchArticles();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

categoryBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        categoryBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentCategory = btn.dataset.category;
        currentPage = 1;
        currentSearchQuery = '';
        searchInput.value = '';
        fetchArticles();
    });
});

let searchTimeout;
searchInput.addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
        currentSearchQuery = e.target.value.trim();
        currentPage = 1;
        if (currentSearchQuery) {
            categoryBtns.forEach(b => b.classList.remove('active'));
        }
        fetchArticles();
    }, 500);
});

prevBtn.addEventListener('click', () => {
    if (currentPage > 1) {
        goToPage(currentPage - 1);
    }
});

nextBtn.addEventListener('click', () => {
    const totalPages = Math.ceil(totalResults / pageSize);
    if (currentPage < totalPages) {
        goToPage(currentPage + 1);
    }
});

function showLoading() {
    loadingEl.classList.remove('hidden');
    articlesContainer.innerHTML = '';
}

function hideLoading() {
    loadingEl.classList.add('hidden');
}

function showError(message) {
    errorEl.classList.remove('hidden');
    errorEl.querySelector('p').textContent = message;
}

function hideError() {
    errorEl.classList.add('hidden');
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

fetchArticles();