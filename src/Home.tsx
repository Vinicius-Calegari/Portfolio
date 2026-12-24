import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Empty, ErrorBox, Spinner, useCatalog } from "./App";
import { Logo } from "./Brand";
import Pile from "./Pile";
import type { PileItem } from "./Pile";
import { SalgadoImage, kindOf, salgadoSrc } from "./salgados";
import type { Kind } from "./salgados";
import { chosenIn, nextQuantity, previousQuantity, withQuantity } from "./cento";
import { draftTotal, maskPhone, money, validateGroup } from "./domain";
import type { Config, DraftGrupo, Produto } from "./domain";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const HERO_KINDS: Kind[] = ["coxinha", "risole", "kibe", "bolinha", "enroladinho", "pastel"];
/* One of each at a time, so the kinds land mixed. */
const heroPile = (rounds: number): PileItem[] =>
  Array.from({ length: rounds * HERO_KINDS.length }, (_, i) => ({
    id: `h${i}`,
    kind: HERO_KINDS[i % HERO_KINDS.length],
    count: 1,
  }));
const heroSize = (w: number) => Math.max(74, Math.min(124, w * 0.085));

function Hero({ whatsapp, phone }: { whatsapp: string; phone: string }) {
  const root = useRef<HTMLElement>(null);
  const [items] = useState(() => heroPile(6));
  /* The header shows its own logo only after this one has scrolled away. */
  useEffect(() => {
    const logo = root.current?.querySelector(".hero__logo");
    if (!logo) return;
    const html = document.documentElement;
    html.dataset.heroLogo = "on";
    const seen = new IntersectionObserver(
      ([entry]) => {
        html.dataset.heroLogo = entry.isIntersecting ? "on" : "off";
      },
      { rootMargin: "-84px 0px 0px" },
    );
    seen.observe(logo);
    return () => {
      seen.disconnect();
      delete html.dataset.heroLogo;
    };
  }, []);
  return (
    <section className="hero" ref={root}>
      <div className="hero__inner container">
        <h1>
          <Logo animate className="hero__logo" />
        </h1>
        <div className="hero__copy">
          <p>
            Monte a caixa com os sabores que quiser, escolha o dia e retire ou
            receba em casa, em Ferros.
          </p>
          <div>
            <a className="button gold" href="#cardapio">
              Montar a caixa
            </a>
            <a className="hero__phone" href={whatsapp} target="_blank" rel="noreferrer">
              ou peça no WhatsApp {phone}
            </a>
          </div>
        </div>
      </div>
      <Pile className="hero__pile" items={items} sizeFor={heroSize} />
    </section>
  );
}

const sizeName = (n: number) =>
  n === 50 ? "meio cento" : n === 100 ? "um cento" : `${(n / 100).toLocaleString("pt-BR")} centos`;

function Box({
  group,
  produtos,
  config,
}: {
  group: DraftGrupo;
  produtos: Produto[];
  config: Config;
}) {
  const navigate = useNavigate();
  const size = group.tamanho_total;
  const chosen = chosenIn(group);
  const complete = !validateGroup(group, produtos, config.multiplo_pedido);
  /* Up to 100 pieces are drawn; larger orders share the same box. */
  const capacity = Math.min(100, size);
  const perPiece = size / capacity;
  const sizeFor = useCallback(
    (w: number, h: number) => Math.min(110, Math.sqrt((w * h * 1.3) / capacity)),
    [capacity],
  );
  const items = useMemo<PileItem[]>(
    () =>
      group.itens.map((i) => ({
        id: i.produto_id,
        kind: kindOf(produtos.find((p) => p.id === i.produto_id)),
        count: Math.round(i.quantidade / perPiece),
      })),
    [group.itens, produtos, perPiece],
  );
  return (
    <div className="box">
      <div className="box__open">
        {!chosen && <p>A caixa está vazia. Toque num salgado para colocar.</p>}
        <Pile className="box__pile" items={items} sizeFor={sizeFor} />
      </div>
      <div className="box__front">
        <p className="box__count" aria-live="polite">
          <strong>{chosen}</strong> de {size}
          <span>{complete ? "Caixa cheia" : `Faltam ${size - chosen}`}</span>
        </p>
        <span className="box__price">{money(draftTotal([group], produtos))}</span>
        <button
          type="button"
          className="button gold"
          onClick={() => navigate("/encomendar", { state: { grupo: group } })}
          disabled={!complete}
        >
          Encomendar
        </button>
      </div>
    </div>
  );
}

function Menu({ whatsapp }: { whatsapp: string }) {
  const { config, produtos, loading, error, refresh } = useCatalog();
  const [group, setGroup] = useState<DraftGrupo | null>(null);
  const canOrder = config.recebendo_pedidos && produtos.length > 0;
  const current: DraftGrupo = group || {
    tamanho_total: config.tamanhos.includes(100) ? 100 : config.tamanhos[0],
    itens: [],
  };
  const chosen = chosenIn(current);
  const remaining = current.tamanho_total - chosen;
  /* When every flavor costs the same, say it once instead of on each one. */
  const onePrice =
    produtos.length > 1 &&
    produtos.every((p) => p.preco_cento === produtos[0].preco_cento);
  return (
    <section id="cardapio" className="menu">
      <div className="container">
        {loading ? (
          <Spinner />
        ) : error ? (
          <div className="load-error">
            <h2>Cardápio</h2>
            <ErrorBox text={error} />
            <div className="actions">
              <button className="button secondary" onClick={() => void refresh()}>
                Tentar novamente
              </button>
              <a className="button" href={whatsapp} target="_blank" rel="noreferrer">
                Encomendar pelo WhatsApp
              </a>
            </div>
          </div>
        ) : !produtos.length ? (
          <Empty title="O cardápio on-line está sendo preparado.">
            <p>Pergunte os sabores do dia para a Rosilene e já faça sua encomenda.</p>
            <a className="button" href={whatsapp} target="_blank" rel="noreferrer">
              Perguntar no WhatsApp
            </a>
          </Empty>
        ) : (
          <>
            <div className="menu__heading">
              <h2>{canOrder ? "Monte seu cento" : "Cardápio"}</h2>
              <p>
                {onePrice ? (
                  <>
                    <strong>{money(produtos[0].preco_cento)}</strong> o cento, qualquer
                    sabor. Pode misturar.
                  </>
                ) : (
                  "Preço por cento embaixo de cada sabor. Pode misturar."
                )}
              </p>
              {canOrder && (
                <div className="sizes" role="group" aria-label="Quantos salgados">
                  {config.tamanhos.map((n) => (
                    <button
                      type="button"
                      key={n}
                      aria-pressed={n === current.tamanho_total}
                      disabled={chosen > n}
                      onClick={() => setGroup({ ...current, tamanho_total: n })}
                    >
                      <strong>{n}</strong> {sizeName(n)}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {canOrder ? (
              <Box group={current} produtos={produtos} config={config} />
            ) : (
              <p className="notice">
                As encomendas pelo site estão pausadas.{" "}
                <a href={whatsapp} target="_blank" rel="noreferrer">
                  Peça pelo WhatsApp
                </a>
              </p>
            )}
            <ul className="flavors">
              {produtos.map((p) => {
                const count =
                  current.itens.find((i) => i.produto_id === p.id)?.quantidade || 0;
                const next = nextQuantity(p, count);
                const previous = previousQuantity(p, count);
                const full = next - count > remaining;
                const add = () => setGroup(withQuantity(current, p.id, next));
                const picture = p.foto ? (
                  <img className="is-photo" src={p.foto} alt="" loading="lazy" />
                ) : (
                  <SalgadoImage kind={kindOf(p)} />
                );
                return (
                  <li key={p.id}>
                    {canOrder ? (
                      /* A bigger target for the finger; the "+" below is the labelled one. */
                      <button
                        type="button"
                        className="flavors__art"
                        tabIndex={-1}
                        aria-hidden="true"
                        disabled={full}
                        onClick={add}
                      >
                        {picture}
                      </button>
                    ) : (
                      <div className="flavors__art">{picture}</div>
                    )}
                    <h3>{p.nome}</h3>
                    {p.descricao && <p>{p.descricao}</p>}
                    {!onePrice && <p className="flavors__price">{money(p.preco_cento)} o cento</p>}
                    {canOrder && (
                      <div className="flavors__qty">
                        <button
                          type="button"
                          aria-label={`Diminuir ${p.nome}`}
                          disabled={!count}
                          onClick={() => setGroup(withQuantity(current, p.id, previous))}
                        >
                          −{count ? count - previous : next}
                        </button>
                        <output aria-label={`Quantidade de ${p.nome}`}>{count}</output>
                        <button
                          type="button"
                          aria-label={`Aumentar ${p.nome}`}
                          disabled={full}
                          onClick={add}
                        >
                          +{next - count}
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}

/* The strip of dough from the logo, stretched across the page. It rolls out
   with the scroll and a coxinha rides along it. */
const STRIP =
  "M-20 96C140 20 300 24 430 78C560 132 690 150 830 96C930 56 1040 44 1100 84C1150 120 1138 178 1092 180C1052 182 1040 134 1074 124C1096 118 1108 138 1094 150";
const RIDER_END = 0.66;
const RIDER_REST = "translate(830 96) rotate(-22)";
/* edge, body and light of the dough */
const DOUGH_LAYERS = ["edge", "body", "light"];

function Details({ whatsapp, config: c }: { whatsapp: string; config: Config }) {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 901px) and (prefers-reduced-motion: no-preference)", () => {
        const dough = root.current!.querySelector<SVGPathElement>(".strip__dough")!;
        const rider = root.current!.querySelector(".strip__rider")!;
        const length = dough.getTotalLength();
        const ride = { at: 0 };
        const place = () => {
          const p = dough.getPointAtLength(length * ride.at);
          const q = dough.getPointAtLength(length * ride.at + 4);
          const tilt = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
          rider.setAttribute("transform", `translate(${p.x} ${p.y}) rotate(${tilt})`);
        };
        place();
        gsap
          .timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: root.current,
              start: "top 78%",
              end: "center 45%",
              scrub: 0.6,
            },
          })
          .from(".strip__dough", { strokeDashoffset: 1 }, 0)
          .to(ride, { at: RIDER_END, onUpdate: place }, 0);
        return () => rider.setAttribute("transform", RIDER_REST);
      });
    },
    { scope: root },
  );
  return (
    <section className="details" ref={root} aria-labelledby="detalhes">
      <div className="container">
        <svg className="strip" viewBox="0 0 1160 200" aria-hidden="true">
          {DOUGH_LAYERS.map((layer) => (
            <path
              key={layer}
              className={`strip__dough is-${layer}`}
              d={STRIP}
              pathLength={1}
              strokeDasharray="1 1"
            />
          ))}
          <g className="strip__rider" transform={RIDER_REST}>
            <image href={salgadoSrc("coxinha")} x="-46" y="-98" width="92" height="92" />
          </g>
        </svg>
        <h2 id="detalhes">Dia, entrega e pagamento</h2>
        <dl>
          <div>
            <dt>Para quando</dt>
            <dd>
              Pode ser para hoje ou para daqui a até {c.antecedencia_max} dias, com
              horário de 20 em 20 minutos.
            </dd>
          </div>
          <div>
            <dt>Retirada</dt>
            <dd>
              {c.endereco_saida}.{" "}
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.endereco_saida)}`}
                target="_blank"
                rel="noreferrer"
              >
                Ver no mapa
              </a>
            </dd>
          </div>
          <div>
            <dt>Entrega</dt>
            <dd>
              {c.frete_gratis
                ? "Sem custo. É só colocar o endereço no pedido."
                : "O valor aparece no pedido, depois que você coloca o endereço."}
            </dd>
          </div>
          <div>
            <dt>Pagamento</dt>
            <dd>
              {c.pix_chave && c.pix_nome ? "Dinheiro ou Pix." : "Dinheiro."} A Rosilene
              confirma tudo pelo{" "}
              <a href={whatsapp} target="_blank" rel="noreferrer">
                WhatsApp {maskPhone(c.whatsapp)}
              </a>
              .
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

export default function Home() {
  const { config: c, loading } = useCatalog();
  const whatsapp = `https://wa.me/${c.whatsapp}`;
  /* The menu changes the page height once it loads. */
  useEffect(() => {
    if (!loading) ScrollTrigger.refresh();
  }, [loading]);
  return (
    <>
      <Hero whatsapp={whatsapp} phone={maskPhone(c.whatsapp)} />
      <Menu whatsapp={whatsapp} />
      <Details whatsapp={whatsapp} config={c} />
    </>
  );
}
