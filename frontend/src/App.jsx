import { useState, useEffect } from 'react';
import './App.css';

const DEFAULT_PRODUCTS = [
  { id: 1, name: "Samsung Galaxy S26 512GB", system: "Android", price: 4599.00, ram: 12, storage: 512, image: "/images/s26.jpg" },
  { id: 2, name: "Google Pixel 10 5G 12/128GB", system: "Android", price: 2499.00, ram: 12, storage: 128, image: "/images/pixel10.jpg" },
  { id: 3, name: "Motorola edge 70 5G 12/512GB", system: "Android", price: 2599.00, ram: 12, storage: 512, image: "/images/edge70.jpg" },
  { id: 4, name: "Samsung Galaxy A37 5G 6/128GB", system: "Android", price: 1499.00, ram: 6, storage: 128, image: "/images/a37.jpg" },
  { id: 5, name: "Google Pixel 11 5G 12/256GB", system: "Android", price: 3199.00, ram: 12, storage: 256, image: "/images/pixel11.jpg" },
  { id: 6, name: "iPhone 18 Pro 256GB", system: "iOS", price: 6299.00, ram: 8, storage: 256, image: "/images/iphone18pro.jpg" },
  { id: 7, name: "iPhone 17 Pro 256GB", system: "iOS", price: 5399.00, ram: 8, storage: 256, image: "/images/iphone17pro.jpg" },
  { id: 8, name: "iPhone 17 256GB", system: "iOS", price: 3599.00, ram: 8, storage: 256, image: "/images/iphone17.jpg" },
  { id: 9, name: "iPhone Duo 512GB", system: "iOS", price: 10499.00, ram: 12, storage: 512, image: "/images/iphoneduo.jpg" },
  { id: 10, name: "iPhone Air 256GB", system: "iOS", price: 3499.00, ram: 8, storage: 256, image: "/images/iphoneair.jpg" }
];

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

    fetch(`http://127.0.0.1:8000/api/products/${product.id}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setDbProduct(data);
      })
      .catch(() => {});
  }, [product]);

  useEffect(() => {
    const baseStorage = Number(dbProduct.storage) || 256;
    setQuotedPrice(fallbackVariantPrice(dbProduct.price, baseStorage, selectedStorage));

    fetch(`http://127.0.0.1:8000/api/products/${dbProduct.id}/quote?storage=${selectedStorage}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.price === 'number') {
          setQuotedPrice(data.price);
        }
      })
      .catch(() => {});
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
                    <button type="button" onClick={() => onChangeQty(item.id, qty - 1)}>
                      -
                    </button>
                    <span>{qty}</span>
                    <button type="button" onClick={() => onChangeQty(item.id, qty + 1)}>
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
  const [products, setProducts] = useState(DEFAULT_PRODUCTS);
  const [allProducts, setAllProducts] = useState(DEFAULT_PRODUCTS);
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
          entry.item.id === product.id ? { ...entry, qty: entry.qty + 1 } : entry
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
    setCart((prev) =>
      prev.map((entry) =>
        entry.item.id === productId ? { ...entry, qty: nextQty } : entry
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
    fetch('http://127.0.0.1:8000/api/products')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setAllProducts(data);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (search.trim() !== '') params.append('search', search.trim());
    if (filter !== 'all') params.append('system', filter);
    if (sort !== 'default') params.append('sort', sort);
    storageFilter.forEach((s) => params.append('storage', s));
    ramFilter.forEach((r) => params.append('ram', r));

    fetch(`http://127.0.0.1:8000/api/products?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setProducts(data);
        }
      })
      .catch(() => {});
  }, [search, filter, sort, storageFilter, ramFilter]);

  const storageOptions = [...new Set(allProducts.map((p) => Number(p.storage)))].sort((a, b) => b - a);
  const ramOptions = [...new Set(allProducts.map((p) => Number(p.ram)))].sort((a, b) => b - a);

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
          {products.length === 0 && <p className="empty">Brak telefonów dla wybranych filtrów.</p>}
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