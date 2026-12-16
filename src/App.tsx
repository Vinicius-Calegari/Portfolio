import {
  createContext,
  useContext,
  useEffect,
  useState,
  lazy,
  Suspense,
} from "react";
import type { ReactNode } from "react";
import { Link, Route, Routes, NavLink } from "react-router-dom";
import {
  ArrowUpRight,
  ChefHat,
  MapPin,
  MessageCircle,
  ShoppingBag,
} from "lucide-react";
import { catalog, configured } from "./api";
import { defaultConfig, maskPhone, money } from "./domain";
import type { Config, Produto } from "./domain";
import OrderForm from "./OrderForm";
import Tray, { flavorColor } from "./Tray";
import { ThemeToggle, Wordmark } from "./Brand";
const Admin = lazy(() => import("./Admin"));
export interface CatalogContext {
  produtos: Produto[];
  config: Config;
  bloqueadas: string[];
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
}
const Context = createContext<CatalogContext>(null!);
export const useCatalog = () => useContext(Context);
export const ErrorBox = ({ text }: { text: string }) =>
  text ? (
    <div className="notice error" role="alert">
      {text}
    </div>
  ) : null;
export const Empty = ({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) => (
  <div className="empty">
    <ChefHat size={38} />
    <h3>{title}</h3>
    {children}
  </div>
);
export const Spinner = () => (
  <div className="loading" role="status">
    <span className="spinner" />
    Carregando…
  </div>
);
export function ProductPhoto({ product }: { product: Produto }) {
  return product.foto ? (
    <img
      src={product.foto}
      alt={product.nome}
      loading="lazy"
      onError={(e) => {
        e.currentTarget.style.display = "none";
      }}
    />
  ) : (
    <div className="photo-placeholder">
      <ChefHat strokeWidth={1.2} size={42} />
      <span>Foto em breve</span>
    </div>
  );
}
function Header() {
  return (
    <header className="site-header">
      <Link className="home-link" to="/" aria-label="Salgados Rosilene, início">
        <Wordmark />
      </Link>
      <nav>
        <a href="/#cardapio">Cardápio</a>
        <ThemeToggle />
        <Link to="/encomendar" className="button small">
          <ShoppingBag size={17} /> Fazer encomenda
        </Link>
      </nav>
    </header>
  );
}
/* The hero tray: a full cento split in four tones. No flavor names, since
   the real menu comes from the panel. */
const HERO_TRAY = [
  { key: "a", color: flavorColor(0), quantity: 34 },
  { key: "b", color: flavorColor(1), quantity: 26 },
  { key: "c", color: flavorColor(2), quantity: 22 },
  { key: "d", color: flavorColor(3), quantity: 18 },
];
function Home() {
  const { config: c, produtos, loading, error, refresh } = useCatalog();
  const whatsapp = `https://wa.me/${c.whatsapp}`;
  return (
    <>
      <section className="hero container">
        <div className="hero-copy">
          <h1>Tem encontro. Tem conversa. Tem Rosilene.</h1>
          <p>
            Monte seu cento misturando os sabores que quiser. A Rosilene
            prepara, e você retira ou recebe em casa, em Ferros.
          </p>
          <div className="actions">
            <Link className="button" to="/encomendar">
              <ShoppingBag size={19} /> Montar minha encomenda
            </Link>
            <a
              className="button secondary"
              href={whatsapp}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle size={19} /> Falar no WhatsApp
            </a>
          </div>
        </div>
        <figure className="hero-tray">
          <Tray
            total={100}
            slices={HERO_TRAY}
            animate
            label="Ilustração de uma bandeja com cem salgados"
          />
          <figcaption>
            Um cento são 100 salgados. Meio cento, 50.
          </figcaption>
        </figure>
      </section>
      <section className="how container" aria-labelledby="como">
        <h2 id="como">Como encomendar</h2>
        <ol>
          <li>
            <h3>Escolha o tamanho</h3>
            <p>Meio cento, um cento ou a quantidade que a sua festa pedir.</p>
          </li>
          <li>
            <h3>Divida entre os sabores</h3>
            <p>A bandeja vai enchendo e mostra quantos salgados faltam.</p>
          </li>
          <li>
            <h3>Marque o dia e confirme</h3>
            <p>Escolha data e horário. A Rosilene confirma pelo WhatsApp.</p>
          </li>
        </ol>
      </section>
      <section id="cardapio" className="container catalog-section">
        <div className="section-heading">
          <h2>Cardápio</h2>
          <p>Preços por cento. Dá para misturar sabores no mesmo cento.</p>
        </div>
        {loading ? (
          <Spinner />
        ) : error ? (
          <div className="load-error">
            <ErrorBox text={error} />
            <div className="actions">
              <button className="button secondary" onClick={() => void refresh()}>
                Tentar novamente
              </button>
              <a className="button" href={whatsapp} target="_blank" rel="noreferrer">
                <MessageCircle size={18} /> Encomendar pelo WhatsApp
              </a>
            </div>
          </div>
        ) : produtos.length ? (
          <ul className="menu-list">
            {produtos.map((p, i) => (
              <li className="menu-item" key={p.id}>
                {p.foto ? (
                  <div className="menu-photo">
                    <ProductPhoto product={p} />
                  </div>
                ) : (
                  <span
                    className="menu-swatch"
                    style={{ background: flavorColor(i) }}
                    aria-hidden="true"
                  />
                )}
                <div className="menu-copy">
                  <h3>{p.nome}</h3>
                  {p.descricao && <p>{p.descricao}</p>}
                </div>
                <strong className="menu-price">
                  {money(p.preco_cento)} <small>o cento</small>
                </strong>
                <Link
                  className="menu-add"
                  to="/encomendar"
                  aria-label={`Encomendar ${p.nome}`}
                >
                  <ShoppingBag size={19} />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Empty title="O cardápio on-line está sendo preparado.">
            <p>
              Enquanto isso, fale com a Rosilene para consultar os sabores e
              fazer sua encomenda.
            </p>
            <a
              className="button secondary"
              href={whatsapp}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle size={18} /> Consultar pelo WhatsApp
            </a>
          </Empty>
        )}
      </section>
      <section className="visit-band container">
        <div>
          <h2>Retire ou receba em casa</h2>
          <p>
            <MapPin size={18} />
            {c.endereco_saida}
          </p>
        </div>
        <a
          className="button"
          href={whatsapp}
          target="_blank"
          rel="noreferrer"
        >
          <MessageCircle size={18} />
          {maskPhone(c.whatsapp)}
        </a>
      </section>
    </>
  );
}
function Privacy() {
  const { config } = useCatalog();
  return (
    <article className="container prose">
      <h1>Aviso de privacidade</h1>
      <p>{config.aviso_privacidade}</p>
      <h2>O que guardamos</h2>
      <p>
        Nome, WhatsApp, itens escolhidos, datas, informações de pagamento e, em
        entregas, endereço e referência. Registramos também o aceite deste aviso
        e controles técnicos para evitar envios indevidos.
      </p>
      <h2>Contato e exclusão</h2>
      <p>
        Você pode pedir acesso, correção ou exclusão de seus dados pelo WhatsApp{" "}
        <a href={`https://wa.me/${config.whatsapp}`}>
          {maskPhone(config.whatsapp)}
        </a>
        . Os contatos feitos a partir da encomenda são usados para confirmação e
        cobrança, quando necessária.
      </p>
      <p>
        Usamos Supabase para guardar os dados e a hospedagem do site para
        disponibilizar o serviço. Quando o cálculo de entrega estiver ativado, o
        endereço é enviado ao serviço de mapas para estimar a rota.
      </p>
      <Link to="/">Voltar ao início</Link>
    </article>
  );
}
export default function App() {
  const [state, setState] = useState({
    produtos: [] as Produto[],
    config: defaultConfig,
    bloqueadas: [] as string[],
    loading: true,
    error: "",
  });
  const refresh = async () => {
    try {
      if (!configured)
        throw new Error(
          "O site está sendo configurado. Fale conosco pelo WhatsApp.",
        );
      setState((s) => ({ ...s, loading: true, error: "" }));
      const data = await catalog();
      setState({ ...data, loading: false, error: "" });
    } catch (e) {
      setState((s) => ({
        ...s,
        loading: false,
        // A network failure reads "Failed to fetch": say what to do instead.
        error:
          e instanceof Error && !/fetch|network|load failed/i.test(e.message)
            ? e.message
            : "Não conseguimos carregar o cardápio agora. Tente de novo em instantes ou faça sua encomenda pelo WhatsApp.",
      }));
    }
  };
  useEffect(() => {
    void refresh();
  }, []);
  return (
    <Context.Provider value={{ ...state, refresh }}>
      <Routes>
        <Route
          path="/painel/*"
          element={
            <Suspense fallback={<Spinner />}>
              <Admin />
            </Suspense>
          }
        />
        <Route
          path="*"
          element={
            <>
              <Header />
              <main>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/encomendar" element={<OrderForm />} />
                  <Route path="/privacidade" element={<Privacy />} />
                  <Route
                    path="*"
                    element={
                      <Empty title="Página não encontrada">
                        <Link to="/">Voltar ao início</Link>
                      </Empty>
                    }
                  />
                </Routes>
              </main>
              <footer className="site-footer container">
                <Wordmark />
                <span>Ferros, Minas Gerais</span>
                <div>
                  <Link to="/privacidade">Privacidade</Link>
                  <NavLink to="/painel">
                    Acesso da Rosilene <ArrowUpRight size={14} />
                  </NavLink>
                </div>
              </footer>
            </>
          }
        />
      </Routes>
    </Context.Provider>
  );
}
