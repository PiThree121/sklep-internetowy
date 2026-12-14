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
    const [checkoutMode, setCheckoutMode] = useState(false);
    const [customerName, setCustomerName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [address, setAddress] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [orderSuccessId, setOrderSuccessId] = useState(null);
    const [orderError, setOrderError] = useState(null);

    useEffect(() => {
        if (!isOpen) {
            setCheckoutMode(false);
            setOrderError(null);
            setOrderSuccessId(null);
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const totalPrice = cartItems.reduce((sum, entry) => sum + entry.item.price * entry.qty, 0);

    const handleSubmitOrder = async (e) => {
        e.preventDefault();
        setOrderError(null);
        setSubmitting(true);

        try {
            const res = await fetch(`${API_URL}/api/orders`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    customer_name: customerName,
                    email,
                    phone,
                    address,
                    items: cartItems.map((entry) => ({
                        name: entry.item.name,
                        qty: entry.qty,
                        price: entry.item.price
                    }))
                })
            });

            if (!res.ok) throw new Error();
            const data = await res.json();

            setOrderSuccessId(data.id);
            setCustomerName('');
            setEmail('');
            setPhone('');
            setAddress('');
            setCheckoutMode(false);
            onClear();
        } catch {
            setOrderError('Nie udało się wysłać zamówienia.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="cart-backdrop" onClick={onClose}>
            <aside className="cart-drawer" onClick={(e) => e.stopPropagation()}>
                <div className="cart-body">
                    <div className="cart-header">
                        <h2>{checkoutMode ? 'Dane do wysyłki' : 'Koszyk'}</h2>
                        <button type="button" className="cart-close" onClick={onClose}>
                            ✕
                        </button>
                    </div>

                    {orderSuccessId ? (
                        <div className="order-success-box">
                            <h3>Zamówienie #{orderSuccessId} przyjęte</h3>
                            <p>Dziękujemy za zakup. Zamówienie trafiło do realizacji.</p>
                            <button type="button" className="detail-add-btn full-btn" onClick={onClose}>
                                Zamknij
                            </button>
                        </div>
                    ) : cartItems.length === 0 ? (
                        <p className="cart-empty">Twój koszyk jest pusty.</p>
                    ) : checkoutMode ? (
                        <form id="checkout-form" className="checkout-form" onSubmit={handleSubmitOrder}>
                            <label>
                                Imię i nazwisko
                                <input
                                    type="text"
                                    required
                                    value={customerName}
                                    onChange={(e) => setCustomerName(e.target.value)}
                                />
                            </label>
                            <label>
                                Adres e-mail
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                />
                            </label>
                            <label>
                                Numer telefonu
                                <input
                                    type="tel"
                                    required
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                />
                            </label>
                            <label>
                                Adres dostawy
                                <textarea
                                    required
                                    rows={3}
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
                                />
                            </label>
                            {orderError && <p className="order-error">{orderError}</p>}
                        </form>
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

                {!orderSuccessId && cartItems.length > 0 && (
                    <div className="cart-footer">
                        <div className="cart-total">
                            <span>Razem:</span>
                            <span>{formatPrice(totalPrice)}</span>
                        </div>

                        {checkoutMode ? (
                            <div className="checkout-actions">
                                <button
                                    type="submit"
                                    form="checkout-form"
                                    className="detail-add-btn full-btn"
                                    disabled={submitting}
                                >
                                    {submitting ? 'Wysyłanie...' : 'Zamawiam i płacę'}
                                </button>
                                <button
                                    type="button"
                                    className="cart-clear"
                                    onClick={() => setCheckoutMode(false)}
                                >
                                    Wróć do koszyka
                                </button>
                            </div>
                        ) : (
                            <div className="checkout-actions">
                                <button
                                    type="button"
                                    className="detail-add-btn full-btn"
                                    onClick={() => setCheckoutMode(true)}
                                >
                                    Przejdź do zamówienia
                                </button>
                                <button type="button" className="cart-clear" onClick={onClear}>
                                    Wyczyść koszyk
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </aside>
        </div>
    );
}

function OrdersView({ adminPassword, onLogin, onLogout, onBack }) {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(false);
    const [passwordInput, setPasswordInput] = useState('');
    const [authError, setAuthError] = useState(null);

    const fetchOrders = async (pwd = adminPassword) => {
        if (!pwd) return false;
        setLoading(true);
        setAuthError(null);
        try {
            const res = await fetch(`${API_URL}/api/orders`, {
                headers: { 'X-Admin-Password': pwd }
            });
            if (res.status === 401) {
                onLogout();
                setAuthError('Nieprawidłowe hasło administratora.');
                return false;
            }
            const data = res.ok ? await res.json() : [];
            setOrders(Array.isArray(data) ? data : []);
            return true;
        } catch {
            setOrders([]);
            return false;
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (adminPassword) {
            fetchOrders(adminPassword);
        }
    }, [adminPassword]);

    const handleLoginSubmit = async (e) => {
        e.preventDefault();
        const ok = await fetchOrders(passwordInput);
        if (ok) {
            onLogin(passwordInput);
            setPasswordInput('');
        }
    };

    const handleStatusChange = async (orderId, newStatus) => {
        await fetch(`${API_URL}/api/orders/${orderId}/status`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'X-Admin-Password': adminPassword
            },
            body: JSON.stringify({ status: newStatus })
        });
        fetchOrders();
    };

    const handleDeleteOrder = async (orderId) => {
        await fetch(`${API_URL}/api/orders/${orderId}`, {
            method: 'DELETE',
            headers: { 'X-Admin-Password': adminPassword }
        });
        fetchOrders();
    };

    if (!adminPassword) {
        return (
            <div className="orders-page">
                <div className="detail-top-actions">
                    <button type="button" className="back" onClick={onBack}>
                        ← Wróć do sklepu
                    </button>
                </div>

                <div className="admin-login-box">
                    <h1 className="page-title">Panel administratora</h1>
                    <p className="empty">Podaj hasło, aby zobaczyć listę zamówień do wysyłki.</p>
                    <form className="checkout-form" onSubmit={handleLoginSubmit}>
                        <label>
                            Hasło administratora
                            <input
                                type="password"
                                required
                                placeholder="Wpisz hasło..."
                                value={passwordInput}
                                onChange={(e) => setPasswordInput(e.target.value)}
                            />
                        </label>
                        {authError && <p className="order-error">{authError}</p>}
                        <button type="submit" className="detail-add-btn">
                            Zaloguj się
                        </button>
                    </form>
                </div>
            </div>
        );
    }

    return (
        <div className="orders-page">
            <div className="detail-top-actions">
                <button type="button" className="back" onClick={onBack}>
                    ← Wróć do sklepu
                </button>
                <div className="topbar-actions">
                    <button type="button" className="chip" onClick={() => fetchOrders()}>
                        Odśwież listę
                    </button>
                    <button type="button" className="chip" onClick={onLogout}>
                        Wyloguj admina
                    </button>
                </div>
            </div>

            <h1 className="page-title">Zamówienia do realizacji ({orders.length})</h1>

            {loading ? (
                <p className="empty">Ładowanie zamówień...</p>
            ) : orders.length === 0 ? (
                <p className="empty">Brak złożonych zamówień.</p>
            ) : (
                <div className="orders-list">
                    {orders.map((order) => (
                        <article key={order.id} className="order-card">
                            <div className="order-card-header">
                                <div>
                                    <strong>Zamówienie #{order.id}</strong>
                                    <span className="order-date"> • {order.created_at}</span>
                                </div>
                                <span className={`order-status ${order.status === 'Wysłane' ? 'sent' : 'new'}`}>
                                    {order.status}
                                </span>
                            </div>

                            <div className="order-grid">
                                <div className="order-customer">
                                    <div className="muted-label">Dane odbiorcy i wysyłki:</div>
                                    <div><b>{order.customer_name}</b></div>
                                    <div>Tel: {order.phone} • E-mail: {order.email}</div>
                                    <div className="order-address">Adres: {order.address}</div>
                                </div>

                                <div className="order-items-box">
                                    <div className="muted-label">Zamówione telefony:</div>
                                    <ul className="order-items-list">
                                        {order.items.map((it, idx) => (
                                            <li key={idx}>
                                                {it.qty} × <b>{it.name}</b> ({formatPrice(it.price * it.qty)})
                                            </li>
                                        ))}
                                    </ul>
                                    <div className="order-total-row">
                                        Kwota całkowita: <b>{formatPrice(order.total_price)}</b>
                                    </div>
                                </div>
                            </div>

                            <div className="order-actions">
                                {order.status !== 'Wysłane' ? (
                                    <button
                                        type="button"
                                        className="add-to-cart-btn added"
                                        onClick={() => handleStatusChange(order.id, 'Wysłane')}
                                    >
                                        Oznacz jako wysłane
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        className="chip"
                                        onClick={() => handleStatusChange(order.id, 'Nowe')}
                                    >
                                        Cofnij status na Nowe
                                    </button>
                                )}
                                <button
                                    type="button"
                                    className="cart-remove"
                                    onClick={() => handleDeleteOrder(order.id)}
                                >
                                    Usuń zamówienie
                                </button>
                            </div>
                        </article>
                    ))}
                </div>
            )}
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
    const [showOrders, setShowOrders] = useState(
    () => window.location.hash === '#admin'
);
const [adminPassword, setAdminPassword] = useState(
    () => sessionStorage.getItem('admin_pwd') || ''
);

const handleAdminLogin = (pwd) => {
    sessionStorage.setItem('admin_pwd', pwd);
    setAdminPassword(pwd);
};

const handleAdminLogout = () => {
    sessionStorage.removeItem('admin_pwd');
    setAdminPassword('');
};

useEffect(() => {
    const onHashChange = () => {
        if (window.location.hash === '#admin') {
            setSelectedProduct(null);
            setShowOrders(true);
        }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
}, []);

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
        <span
            className="logo"
            onClick={() => {
                setSelectedProduct(null);
                setShowOrders(false);
                window.history.replaceState(null, '', window.location.pathname);
            }}
        >
            Sklep GSM
        </span>
        <div className="topbar-actions">
            {adminPassword && (
                <button
                    type="button"
                    className={`cart-btn ${showOrders ? 'active-nav' : ''}`}
                    onClick={() => {
                        setSelectedProduct(null);
                        setShowOrders((prev) => !prev);
                    }}
                >
                    Zamówienia
                </button>
            )}
            <button type="button" className="cart-btn" onClick={() => setCartOpen(true)}>
                🛒 Koszyk ({totalCartCount})
            </button>
        </div>
    </header>
);


if (showOrders) {
    return (
        <div className="page">
            {renderTopbar()}
            <main className="container">
                <OrdersView
    adminPassword={adminPassword}
    onLogin={handleAdminLogin}
    onLogout={handleAdminLogout}
    onBack={() => {
        setShowOrders(false);
        window.history.replaceState(null, '', window.location.pathname);
    }}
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