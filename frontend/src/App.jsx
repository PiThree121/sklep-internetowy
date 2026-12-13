import { useState, useEffect } from 'react';
import './App.css';

const API_URL = 'http://127.0.0.1:8000';

// Maksymalna ilość jednej pozycji w koszyku (do czasu dodania kolumny z ilością sztuk w bazie)
const MAX_QTY = 99;

const EXTRA_SPECS = {
    Android: {
        display: '6,6" AMOLED 120 Hz',
        battery: '5000 mAh, szybkie ładowanie',
        connectivity: '5G, Wi-Fi 7, Bluetooth 5.4, USB-C',
        warranty: '24 miesiące (gwarancja producenta)'
    },
    iOS: {
        display: '6,3" Super Retina XDR OLED 120 Hz',
        battery: 'Bateria litowo-jonowa, MagSafe / USB-C',
        connectivity: '5G, Wi-Fi 7, Bluetooth, NFC',
        warranty: '12 miesięcy Apple / 24 miesiące rękojmi'
    }
};

const COLORS = ['Czarny', 'Srebrny', 'Błękitny', 'Bordowy'];

const STORAGE_OPTIONS = [
    { storage: 128, delta: -300 },
    { storage: 256, delta: 0 },
    { storage: 512, delta: 600 },
    { storage: 1024, delta: 1200 }
];

function fallbackVariantPrice(basePrice, baseStorage, targetStorage) {
    const baseOpt = STORAGE_OPTIONS.find((s) => s.storage === Number(baseStorage)) || { delta: 0 };
    const targetOpt = STORAGE_OPTIONS.find((s) => s.storage === Number(targetStorage)) || { delta: 0 };
    return Math.max(499, Number(basePrice) + (targetOpt.delta - baseOpt.delta));
}

function formatPrice(value) {
    const [whole, cents] = Number(value).toFixed(2).split('.');
    return `${Number(whole).toLocaleString('pl-PL')},${cents} zł`;
}

function Price({ value }) {
    const [whole, cents] = Number(value).toFixed(2).split('.');
    return (
        <div className="price">
            {Number(whole).toLocaleString('pl-PL')}
            <sup>{cents}</sup> zł
        </div>
    );
}

function PhoneImage({ item }) {
    const [imgError, setImgError] = useState(false);

    if (item.image && !imgError) {
        return (
            <img
                src={item.image}
                alt={item.name}
                onError={() => setImgError(true)}
            />
        );
    }
    return <div className="phone-art" aria-hidden="true" />;
}

// Pole tekstowe z ilością sztuk: tylko cyfry, zatwierdzane po wyjściu z pola lub Enterem
function QtyInput({ value, onCommit, max = MAX_QTY, ariaLabel = 'Ilość sztuk' }) {
    const [draft, setDraft] = useState(String(value));

    useEffect(() => {
        setDraft(String(value));
    }, [value]);

    const commit = () => {
        const parsed = parseInt(draft, 10);
        if (Number.isNaN(parsed) || parsed < 1) {
            setDraft(String(value));
            return;
        }
        const next = Math.min(parsed, max);
        setDraft(String(next));
        if (next !== value) onCommit(next);
    };

    return (
        <input
            type="text"
            inputMode="numeric"
            className="qty-input"
            value={draft}
            aria-label={ariaLabel}
            onChange={(e) => setDraft(e.target.value.replace(/\D/g, '').slice(0, String(max).length))}
            onFocus={(e) => e.target.select()}
            onBlur={commit}
            onKeyDown={(e) => {
                if (e.key === 'Enter') e.target.blur();
            }}
        />
    );
}

function ProductCard({ item, liked, compared, onLike, onCompare, onOpen, onAddToCart }) {
    const [justAdded, setJustAdded] = useState(false);

    const handleAdd = () => {
        onAddToCart(item);
        setJustAdded(true);
        setTimeout(() => setJustAdded(false), 900);
    };

    return (
        <article className="card">
            <div className="card-main">
                <div className="card-image" onClick={onOpen}>
                    <PhoneImage item={item} />
                </div>

                <div className="card-info">
                    <div className="card-title-row">
                        <h2>
                            <a
                                href={`#produkt-${item.id}`}
                                onClick={(e) => {
                                    e.preventDefault();
                                    onOpen();
                                }}
                            >
                                {item.name}
                            </a>
                        </h2>
                        <button
                            type="button"
                            className={`heart ${liked ? 'active' : ''}`}
                            onClick={onLike}
                            aria-label={liked ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
                            aria-pressed={liked}
                        >
                            {liked ? '♥' : '♡'}
                        </button>
                    </div>

                    <ul className="specs">
                        <li>System: <b>{item.system}</b></li>
                        <li>Pamięć RAM: <b>{item.ram} GB</b></li>
                        <li>Pamięć wbudowana: <b>{item.storage} GB</b></li>
                    </ul>

                    <label className="compare">
                        <input type="checkbox" checked={compared} onChange={onCompare} />
                        Porównaj
                    </label>
                </div>
            </div>

            <div className="card-buy">
                <Price value={item.price} />
                <button
                    type="button"
                    className={`add-to-cart-btn ${justAdded ? 'added' : ''}`}
                    onClick={handleAdd}
                >
                    {justAdded ? 'Dodano ✓' : 'Dodaj do koszyka'}
                </button>
            </div>
        </article>
    );
}

function ProductDetailPage({
    product,
    liked,
    compared,
    onBack,
    onLike,
    onCompare,
    onAddToCart
}) {
    const [dbProduct, setDbProduct] = useState(product);
    const [selectedColor, setSelectedColor] = useState(COLORS[0]);
    const [selectedStorage, setSelectedStorage] = useState(Number(product.storage) || 256);
    const [quotedPrice, setQuotedPrice] = useState(Number(product.price));
    const [justAdded, setJustAdded] = useState(false);

    useEffect(() => {
        setDbProduct(product);
        const defaultStorage = Number(product.storage) || 256;
        setSelectedColor(COLORS[0]);
        setSelectedStorage(defaultStorage);
        setQuotedPrice(Number(product.price));
        window.scrollTo({ top: 0, behavior: 'smooth' });

        fetch(`${API_URL}/api/products/${product.id}`)
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                if (data) setDbProduct(data);
            })
            .catch(() => { });
    }, [product]);

    useEffect(() => {
        const baseStorage = Number(dbProduct.storage) || 256;
        setQuotedPrice(fallbackVariantPrice(dbProduct.price, baseStorage, selectedStorage));

        fetch(`${API_URL}/api/products/${dbProduct.id}/quote?storage=${selectedStorage}`)
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                if (data && typeof data.price === 'number') {
                    setQuotedPrice(data.price);
                }
            })
            .catch(() => { });
    }, [dbProduct, selectedStorage]);

    const extra = EXTRA_SPECS[dbProduct.system] || EXTRA_SPECS.Android;

    const handleBuy = () => {
        const baseName = dbProduct.name.replace(/\s+\d+(?:\/\d+)?GB.*/i, '');
        const configuredProduct = {
            ...dbProduct,
            id: `${dbProduct.id}-${selectedStorage}-${selectedColor}`,
            name: `${baseName} ${selectedStorage}GB (${selectedColor})`,
            storage: selectedStorage,
            price: quotedPrice
        };
        onAddToCart(configuredProduct);
        setJustAdded(true);
        setTimeout(() => setJustAdded(false), 1000);
    };

    return (
        <div className="detail-page">
            <div className="detail-top-actions">
                <button type="button" className="back" onClick={onBack}>
                    ← Wróć do listy smartfonów
                </button>
                <span className="breadcrumb">
                    Smartfony {'›'} {dbProduct.system} {'›'} <b>{dbProduct.name}</b>
                </span>
            </div>

            <div className="detail-grid">
                <div className="detail-gallery">
                    <div className="detail-main-img">
                        <PhoneImage item={dbProduct} />
                    </div>

                    <div className="detail-quick-specs">
                        <div><span>System</span><b>{dbProduct.system}</b></div>
                        <div><span>RAM</span><b>{dbProduct.ram} GB</b></div>
                        <div><span>Pamięć</span><b>{selectedStorage} GB</b></div>
                        <div><span>Kolor</span><b>{selectedColor}</b></div>
                    </div>
                </div>

                <div className="detail-info">
                    <div className="detail-header-row">
                        <div>
                            <span className="badge">Dostępny od ręki • Wysyłka 24h</span>
                            <h1 className="page-title detail-title">{dbProduct.name}</h1>
                            <div className="detail-sub">
                                Model #{dbProduct.id} • Wybrany wariant: <b>{selectedStorage} GB</b>, kolor <b>{selectedColor}</b>
                            </div>
                        </div>

                        <button
                            type="button"
                            className={`heart ${liked ? 'active' : ''}`}
                            onClick={onLike}
                            aria-label={liked ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
                            aria-pressed={liked}
                        >
                            {liked ? '♥' : '♡'}
                        </button>
                    </div>

                    <div className="detail-config">
                        <div className="config-block">
                            <div className="config-label">Pamięć wbudowana:</div>
                            <div className="variant-pills">
                                {STORAGE_OPTIONS.map((opt) => (
                                    <button
                                        key={opt.storage}
                                        type="button"
                                        className={`variant-btn ${selectedStorage === opt.storage ? 'active' : ''}`}
                                        onClick={() => setSelectedStorage(opt.storage)}
                                    >
                                        {opt.storage} GB
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="config-block">
                            <div className="config-label">Kolor obudowy:</div>
                            <div className="variant-pills">
                                {COLORS.map((color) => (
                                    <button
                                        key={color}
                                        type="button"
                                        className={`variant-btn ${selectedColor === color ? 'active' : ''}`}
                                        onClick={() => setSelectedColor(color)}
                                    >
                                        {color}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="detail-buy-box">
                        <div>
                            <div className="muted-label">Cena za wybrany wariant</div>
                            <Price value={quotedPrice} />
                        </div>

                        <button
                            type="button"
                            className={`detail-add-btn ${justAdded ? 'added' : ''}`}
                            onClick={handleBuy}
                        >
                            {justAdded ? 'Dodano do koszyka ✓' : 'Dodaj do koszyka'}
                        </button>
                    </div>

                    <label className="compare detail-compare">
                        <input type="checkbox" checked={compared} onChange={onCompare} />
                        Dodaj do porównania
                    </label>
                </div>
            </div>

            <section className="detail-specs-section">
                <h2>Specyfikacja techniczna</h2>
                <table className="specs-table">
                    <tbody>
                        <tr>
                            <th>System operacyjny</th>
                            <td>{dbProduct.system}</td>
                        </tr>
                        <tr>
                            <th>Pamięć RAM</th>
                            <td>{dbProduct.ram} GB</td>
                        </tr>
                        <tr>
                            <th>Pamięć wbudowana</th>
                            <td>{selectedStorage} GB</td>
                        </tr>
                        <tr>
                            <th>Ekran</th>
                            <td>{extra.display}</td>
                        </tr>
                        <tr>
                            <th>Bateria i ładowanie</th>
                            <td>{extra.battery}</td>
                        </tr>
                        <tr>
                            <th>Łączność</th>
                            <td>{extra.connectivity}</td>
                        </tr>
                        <tr>
                            <th>Gwarancja</th>
                            <td>{extra.warranty}</td>
                        </tr>
                    </tbody>
                </table>
            </section>
        </div>
    );
}

function CartDrawer({ isOpen, onClose, cartItems, onChangeQty, onRemove, onClear }) {
    if (!isOpen) return null;

    const totalPrice = cartItems.reduce((sum, entry) => sum + entry.item.price * entry.qty, 0);

    return (
        <div className="cart-backdrop" onClick={onClose}>
            <aside className="cart-drawer" onClick={(e) => e.stopPropagation()}>
                <div className="cart-body">
                    <div className="cart-header">
                        <h2>Koszyk</h2>
                        <button type="button" className="cart-close" onClick={onClose}>
                            ✕
                        </button>
                    </div>

                    {cartItems.length === 0 ? (
                        <p className="cart-empty">Twój koszyk jest pusty.</p>
                    ) : (
                        <ul className="cart-list">
                            {cartItems.map(({ item, qty }) => (
                                <li key={item.id} className="cart-item">
                                    <div className="cart-item-name">{item.name}</div>
                                    <div className="cart-item-price">{formatPrice(item.price * qty)}</div>
                                    <div className="cart-item-actions">
                                        <button
                                            type="button"
                                            className="qty-btn"
                                            onClick={() => onChangeQty(item.id, qty - 1)}
                                            aria-label="Zmniejsz ilość"
                                        >
                                            −
                                        </button>
                                        <QtyInput
                                            value={qty}
                                            onCommit={(next) => onChangeQty(item.id, next)}
                                            ariaLabel={`Ilość sztuk: ${item.name}`}
                                        />
                                        <button
                                            type="button"
                                            className="qty-btn"
                                            onClick={() => onChangeQty(item.id, qty + 1)}
                                            disabled={qty >= MAX_QTY}
                                            aria-label="Zwiększ ilość"
                                        >
                                            +
                                        </button>
                                        <button
                                            type="button"
                                            className="cart-remove"
                                            onClick={() => onRemove(item.id)}
                                        >
                                            Usuń
                                        </button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                <div className="cart-footer">
                    <div className="cart-total">
                        <span>Razem:</span>
                        <span>{formatPrice(totalPrice)}</span>
                    </div>
                    {cartItems.length > 0 && (
                        <button type="button" className="cart-clear" onClick={onClear}>
                            Wyczyść koszyk
                        </button>
                    )}
                </div>
            </aside>
        </div>
    );
}

export default function App() {
    const [products, setProducts] = useState([]);
    const [allProducts, setAllProducts] = useState([]);
    const [filterOptions, setFilterOptions] = useState({ ram: [], storage: [] });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState('all');
    const [sort, setSort] = useState('default');
    const [storageFilter, setStorageFilter] = useState([]);
    const [ramFilter, setRamFilter] = useState([]);
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [liked, setLiked] = useState([]);
    const [compared, setCompared] = useState([]);
    const [cart, setCart] = useState([]);
    const [cartOpen, setCartOpen] = useState(false);

    const totalCartCount = cart.reduce((sum, entry) => sum + entry.qty, 0);

    const handleAddToCart = (product) => {
        setCart((prev) => {
            const existing = prev.find((entry) => entry.item.id === product.id);
            if (existing) {
                return prev.map((entry) =>
                    entry.item.id === product.id
                        ? { ...entry, qty: Math.min(entry.qty + 1, MAX_QTY) }
                        : entry
                );
            }
            return [...prev, { item: product, qty: 1 }];
        });
    };

    const handleChangeQty = (productId, nextQty) => {
        if (nextQty <= 0) {
            setCart((prev) => prev.filter((entry) => entry.item.id !== productId));
            return;
        }
        const safeQty = Math.min(nextQty, MAX_QTY);
        setCart((prev) =>
            prev.map((entry) =>
                entry.item.id === productId ? { ...entry, qty: safeQty } : entry
            )
        );
    };

    const handleRemoveFromCart = (productId) => {
        setCart((prev) => prev.filter((entry) => entry.item.id !== productId));
    };

    const handleClearCart = () => {
        setCart([]);
    };

    useEffect(() => {
        fetch(`${API_URL}/api/products`)
            .then((res) => {
                if (!res.ok) throw new Error(`Błąd serwera: ${res.status}`);
                return res.json();
            })
            .then((data) => {
                if (Array.isArray(data)) setAllProducts(data);
            })
            .catch(() => { });
    }, []);

    useEffect(() => {
        fetch(`${API_URL}/api/filters`)
            .then((res) => {
                if (!res.ok) throw new Error(`Błąd serwera: ${res.status}`);
                return res.json();
            })
            .then((data) => {
                setFilterOptions({
                    ram: Array.isArray(data.ram) ? data.ram.map(Number) : [],
                    storage: Array.isArray(data.storage) ? data.storage.map(Number) : []
                });
            })
            .catch(() => { });
    }, []);

    useEffect(() => {
        setRamFilter((prev) => {
            const next = prev.filter((v) => filterOptions.ram.includes(v));
            return next.length === prev.length ? prev : next;
        });
        setStorageFilter((prev) => {
            const next = prev.filter((v) => filterOptions.storage.includes(v));
            return next.length === prev.length ? prev : next;
        });
    }, [filterOptions]);

    useEffect(() => {
        const params = new URLSearchParams();
        if (search.trim() !== '') params.append('search', search.trim());
        if (filter !== 'all') params.append('system', filter);
        if (sort !== 'default') params.append('sort', sort);
        storageFilter.forEach((s) => params.append('storage', s));
        ramFilter.forEach((r) => params.append('ram', r));

        setLoading(true);
        fetch(`${API_URL}/api/products?${params.toString()}`)
            .then((res) => {
                if (!res.ok) throw new Error(`Błąd serwera: ${res.status}`);
                return res.json();
            })
            .then((data) => {
                if (Array.isArray(data)) {
                    setProducts(data);
                    setError(null);
                }
            })
            .catch(() => setError('Nie udało się pobrać produktów. Czy backend jest uruchomiony?'))
            .finally(() => setLoading(false));
    }, [search, filter, sort, storageFilter, ramFilter]);

    const storageOptions = filterOptions.storage;
    const ramOptions = filterOptions.ram;

    const toggle = (list, setList, value) =>
        setList(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

    const countAll = allProducts.length;
    const countAndroid = allProducts.filter((p) => p.system.toLowerCase() === 'android').length;
    const countIOS = allProducts.filter((p) => p.system.toLowerCase() === 'ios').length;

    const renderTopbar = () => (
        <header className="topbar">
            <span className="logo" onClick={() => setSelectedProduct(null)}>
                Sklep GSM
            </span>
            <button type="button" className="cart-btn" onClick={() => setCartOpen(true)}>
                🛒 Koszyk ({totalCartCount})
            </button>
        </header>
    );

    if (selectedProduct) {
        return (
            <div className="page">
                {renderTopbar()}
                <main className="container">
                    <ProductDetailPage
                        product={selectedProduct}
                        liked={liked.includes(selectedProduct.id)}
                        compared={compared.includes(selectedProduct.id)}
                        onBack={() => setSelectedProduct(null)}
                        onLike={() => toggle(liked, setLiked, selectedProduct.id)}
                        onCompare={() => toggle(compared, setCompared, selectedProduct.id)}
                        onAddToCart={handleAddToCart}
                    />
                </main>
                <CartDrawer
                    isOpen={cartOpen}
                    onClose={() => setCartOpen(false)}
                    cartItems={cart}
                    onChangeQty={handleChangeQty}
                    onRemove={handleRemoveFromCart}
                    onClear={handleClearCart}
                />
            </div>
        );
    }

    const chips = [
        { key: 'all', label: `Wszystkie (${countAll})` },
        { key: 'Android', label: `Android (${countAndroid})` },
        { key: 'iOS', label: `iOS (${countIOS})` }
    ];

    return (
        <div className="page">
            {renderTopbar()}

            <main className="container">
                <h1 className="page-title">Smartfony</h1>

                <input
                    type="text"
                    className="search-input"
                    placeholder="Szukaj telefonu..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />

                <div className="toolbar">
                    <div className="chips">
                        {chips.map((c) => (
                            <button
                                key={c.key}
                                type="button"
                                className={`chip ${filter.toLowerCase() === c.key.toLowerCase() ? 'active' : ''}`}
                                onClick={() => setFilter(c.key)}
                            >
                                {c.label}
                            </button>
                        ))}
                    </div>

                    <select className="sort" value={sort} onChange={(e) => setSort(e.target.value)}>
                        <option value="default">Sortuj: domyślnie</option>
                        <option value="asc">Cena: od najniższej</option>
                        <option value="desc">Cena: od najwyższej</option>
                    </select>
                </div>

                <details className="filters">
                    <summary>Filtry</summary>

                    <details className="filter-group" open>
                        <summary>Pamięć wbudowana</summary>
                        {storageOptions.map((v) => (
                            <label key={v}>
                                <input
                                    type="checkbox"
                                    checked={storageFilter.includes(v)}
                                    onChange={() => toggle(storageFilter, setStorageFilter, v)}
                                />
                                {v} GB
                            </label>
                        ))}
                    </details>

                    <details className="filter-group" open>
                        <summary>Pamięć RAM</summary>
                        {ramOptions.map((v) => (
                            <label key={v}>
                                <input
                                    type="checkbox"
                                    checked={ramFilter.includes(v)}
                                    onChange={() => toggle(ramFilter, setRamFilter, v)}
                                />
                                {v} GB
                            </label>
                        ))}
                    </details>
                </details>

                <section className="list">
                    {error && <p className="empty">{error}</p>}
                    {!error && loading && products.length === 0 && <p className="empty">Ładowanie...</p>}
                    {!error && !loading && products.length === 0 && (
                        <p className="empty">Brak telefonów dla wybranych filtrów.</p>
                    )}
                    {products.map((item) => (
                        <ProductCard
                            key={item.id}
                            item={item}
                            liked={liked.includes(item.id)}
                            compared={compared.includes(item.id)}
                            onLike={() => toggle(liked, setLiked, item.id)}
                            onCompare={() => toggle(compared, setCompared, item.id)}
                            onOpen={() => setSelectedProduct(item)}
                            onAddToCart={handleAddToCart}
                        />
                    ))}
                </section>
            </main>

            <CartDrawer
                isOpen={cartOpen}
                onClose={() => setCartOpen(false)}
                cartItems={cart}
                onChangeQty={handleChangeQty}
                onRemove={handleRemoveFromCart}
                onClear={handleClearCart}
            />
        </div>
    );
}