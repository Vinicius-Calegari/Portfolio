import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  lazy,
  Suspense,
} from "react";
import type { ReactNode } from "react";
import {
  Link,
  Route,
  Routes,
  useLocation,
  useNavigationType,
} from "react-router-dom";
import { catalog, configured } from "./api";
import { defaultConfig, maskPhone } from "./domain";
import type { Config, Produto } from "./domain";
import OrderForm from "./OrderForm";
import Home from "./Home";
import { SalgadoImage, kindOf } from "./salgados";
import { Logo } from "./Brand";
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
      <SalgadoImage kind={kindOf(product)} />
    </div>
  );
}
function Header() {
  return (
    <header className="site-header">
      <Link className="home-link" to="/" aria-label="Rosilene Salgados e Massas, início">
        <Logo />
      </Link>
      <nav>
        <a href="/#cardapio">Cardápio</a>
        <Link to="/encomendar" className="button gold small">
          Fazer encomenda
        </Link>
      </nav>
    </header>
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
/* A new page opens at the top; going back keeps the browser's position. */
function useScrollToTop() {
  const { pathname, hash } = useLocation();
  const type = useNavigationType();
  useLayoutEffect(() => {
    if (type !== "POP" && !hash)
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname]);
}
/* Only the panel has a dark theme; index.html does the same on a full load.
   Runs before the children render, since ThemeToggle reads the attribute. */
function usePanelTheme() {
  const panel = useLocation().pathname.startsWith("/painel");
  useMemo(() => {
    let theme: string | null = "light";
    if (panel) {
      try {
        theme = localStorage.getItem("tema");
      } catch {
        theme = null;
      }
      theme ||= window.matchMedia?.("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
    }
    document.documentElement.dataset.theme = theme;
  }, [panel]);
}
export default function App() {
  useScrollToTop();
  usePanelTheme();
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
              <footer className="site-footer">
                <div className="container">
                  <Logo />
                  <div>
                    <Link to="/privacidade">Privacidade</Link>
                    <Link to="/painel">Acesso da Rosilene</Link>
                  </div>
                </div>
              </footer>
            </>
          }
        />
      </Routes>
    </Context.Provider>
  );
}
