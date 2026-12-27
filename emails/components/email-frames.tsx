import { Img } from "@react-email/components";
import * as React from "react";
import { COMPANY } from "@/config/company";
import { hasCompanyName } from "@/lib/brand-name";
import type { EmailBrandLogo, EmailDesign } from "./email-design";
import { LOOKS, type EmailLook } from "./email-looks";
import { EMAIL } from "./email-styles";

/** The frames of LIT Template Two, Three and Four around the message of an email. */
export interface FrameProps {
  design: EmailDesign;
  brandLogo: EmailBrandLogo;
  eyebrow: string;
  title: React.ReactNode;
  intro?: React.ReactNode;
  /** The message with its facts, boxes and buttons. */
  body: React.ReactNode;
  footer: React.ReactNode;
}

const site = COMPANY.websiteUrl;
const ART = `${site}/email-assets/lit-templates`;
type Style = React.CSSProperties;
/** Attributes that old mail programs need and React does not know. */
const old = (attributes: Record<string, string>) => attributes as unknown as React.TdHTMLAttributes<HTMLTableCellElement>;
const cell = (color: string, style: Style = {}) => ({ ...old({ bgcolor: color }), style: { backgroundColor: color, ...style } });

function Table({ children, width, className, style, align = "center" }: { children: React.ReactNode; width?: number; className?: string; style?: Style; align?: "left" | "center" | "right" }) {
  return (
    <table role="presentation" cellPadding={0} cellSpacing={0} width={width ?? "100%"} align={align} className={className} style={{ borderCollapse: "separate", ...(width ? { width: `${width}px`, maxWidth: "100%", margin: align === "center" ? "0 auto" : undefined } : {}), ...style }}>
      <tbody>{children}</tbody>
    </table>
  );
}
const Picture = ({ file, w, h, alt = "", className, style }: { file: string; w: number; h: number; alt?: string; className?: string; style?: Style }) => (
  <Img src={`${ART}/${file}`} alt={alt} width={w} height={h} className={className} style={{ display: "block", width: `${w}px`, maxWidth: "100%", height: "auto", margin: "0 auto", ...style }} />
);
const Gap = ({ h }: { h: number }) => <div style={{ height: `${h}px`, lineHeight: `${h}px`, fontSize: "1px" }}>&nbsp;</div>;

const BRANDS = {
  lit: { logo: "lit-company-round.png", name: COMPANY.displayName },
  "logic-si": { logo: "logic-si-logo.png", name: "Logic Super Intelligence" },
} as const;
/** The complete round logo and the name beside it, always on one line. */
function Brand({ brandLogo, style, caps = false }: { brandLogo: EmailBrandLogo; style: Style; caps?: boolean }) {
  const { logo, name } = BRANDS[brandLogo];
  return (
    <a href={site} style={{ textDecoration: "none" }}>
      <table role="presentation" cellPadding={0} cellSpacing={0}>
        <tbody>
          <tr>
            <td width="50" className="lit-logobox"><Img src={`${site}/email-assets/logos/${logo}`} alt={`Logo of ${name}`} width={50} height={50} className="lit-logo" style={{ display: "block", minWidth: "50px", borderRadius: "25px", fontSize: "1px", lineHeight: "1px" }} /></td>
            <td className={caps ? "lit-wordmark lit-caps" : "lit-wordmark"} style={{ paddingLeft: "9px", lineHeight: "1.15", whiteSpace: "nowrap", ...(caps ? { textTransform: "uppercase" } : {}), ...style }}>{name}</td>
          </tr>
        </tbody>
      </table>
    </a>
  );
}
const NAV = [["Services", "services"], ["About", "about/founder"], ["Prices", "pricing"]] as const;
const Nav = ({ style }: { style: Style }) => <>{NAV.map(([label, path]) => <a key={path} href={`${site}/${path}`} style={{ textDecoration: "none", whiteSpace: "nowrap", padding: "0 9px", ...style }}>{label}</a>)}</>;
const SmallButton = ({ fill, ink, radius, font }: { fill: string; ink: string; radius: string; font: string }) => (
  <table role="presentation" cellPadding={0} cellSpacing={0} align="right">
    <tbody><tr><td {...cell(fill, { borderRadius: radius })}><a href={`${site}/contact`} style={{ display: "block", padding: "7px 14px", fontFamily: font, fontSize: "12px", lineHeight: "16px", fontWeight: 600, color: ink, textDecoration: "none", whiteSpace: "nowrap" }}>Contact</a></td></tr></tbody>
  </table>
);
/** A title with the company name is smaller, so that the name stands on one line. */
const titleClass = (title: React.ReactNode) => (hasCompanyName(title) ? "lit-title lit-title-name" : "lit-title");
const titleSize = (title: React.ReactNode, size: number, line: number): Style => (hasCompanyName(title) ? { fontSize: "20px", lineHeight: "26px" } : { fontSize: `${size}px`, lineHeight: `${line}px` });

const TWO = LOOKS.two, WINE = "#641A33", CREAM = TWO.paper, SKY = "#C3D4F0", ORANGE = "#E4552F";
const HAND: Partial<Record<EmailDesign, [string, number, string]>> = { welcome: ["hello.png", 300, "Hello and welcome!"], workspace: ["desk.png", 270, "Your workspace"] };
/** LIT Template Two: pink ground, green bar, handwriting, the message as a paper ticket on wine red. */
function FrameTwo({ design, brandLogo, eyebrow, title, intro, body, footer }: FrameProps) {
  const [hand, width, words] = HAND[design] ?? ["news.png", 270, "Something new"];
  const side = (file: string) => <td className="lit-hide" width="40" {...cell(TWO.ground, { verticalAlign: "top", paddingTop: "34px" })}><Picture file={`two/${file}`} w={40} h={330} /></td>;
  const edge = (file: string) => <tr><td {...old({ height: "10", bgcolor: WINE, background: `${ART}/two/${file}` })} style={{ height: "10px", lineHeight: "10px", fontSize: "1px", backgroundColor: WINE, backgroundImage: `url('${ART}/two/${file}')`, backgroundRepeat: "repeat-x", backgroundPosition: "center top", backgroundSize: "14px 10px" }}>&nbsp;</td></tr>;
  return (
    <Table style={{ backgroundColor: TWO.ground }}>
      <tr>
        <td align="center" className="lit-edge" {...cell(TWO.ground, { padding: "22px 0 28px" })}>
          <Table width={680} className="lit-fluid">
            <tr>
              {side("side-left.png")}
              <td style={{ verticalAlign: "top" }}>
                <Table width={600} className="lit-fluid">
                  <tr><td align="center" {...cell(TWO.button, { padding: "7px 12px", borderRadius: "16px", fontFamily: EMAIL.font, fontSize: "12px", lineHeight: "18px", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: TWO.text })}>{eyebrow}</td></tr>
                  <tr>
                    <td {...cell(TWO.ground, { padding: "11px 12px" })}>
                      <Table>
                        <tr>
                          <td align="left"><Brand brandLogo={brandLogo} style={{ fontFamily: EMAIL.font, fontSize: "13.5px", fontWeight: 700, letterSpacing: "-0.2px", color: WINE }} /></td>
                          <td align="center" className="lit-hide"><Nav style={{ fontFamily: EMAIL.titleFont, fontSize: "15px", color: TWO.text }} /></td>
                          <td align="right" className="lit-small"><SmallButton fill={TWO.button} ink={TWO.text} radius="9px" font={EMAIL.font} /></td>
                        </tr>
                      </Table>
                    </td>
                  </tr>
                  <tr>
                    <td {...cell(CREAM, { borderRadius: "18px 18px 0 0" })}>
                      <Table>
                        <tr>
                          <td className="lit-stack lit-pad" width="336" align="left" style={{ width: "336px", padding: "24px 0 28px 30px", verticalAlign: "middle" }}>
                            <Picture file={`two/${hand}`} w={width} h={96} alt={words} className="lit-hand" style={{ margin: "0 0 6px -6px" }} />
                            <h1 className={titleClass(title)} style={{ margin: 0, fontFamily: EMAIL.titleFont, ...titleSize(title, 33, 38), fontWeight: 300, letterSpacing: "-0.6px", color: WINE, overflowWrap: "anywhere" }}>{title}</h1>
                            {intro ? <div style={{ marginTop: "12px", fontFamily: EMAIL.font, fontSize: "15px", lineHeight: "23px", color: TWO.text }}>{intro}</div> : null}
                          </td>
                          <td className="lit-stack lit-center lit-art" width="264" align="center" style={{ width: "264px", padding: "22px 8px 22px 0", verticalAlign: "middle" }}>
                            {design === "welcome" ? <Picture file="two/photo-collage.png" w={256} h={231} alt="Photos of the founder" /> : <Picture file="two/stickers.png" w={230} h={180} />}
                          </td>
                        </tr>
                      </Table>
                    </td>
                  </tr>
                  <tr><td {...cell(SKY)}><Picture file="two/ticker-services.png" w={600} h={22} className="lit-wide" alt="Website repair, new websites, web apps, AI assistants, voice agents, search and Google" /></td></tr>
                  <tr>
                    <td align="center" {...cell(WINE, { padding: "26px 14px 30px" })}>
                      <Table>
                        {edge("ticket-top.png")}
                        <tr><td className="lit-page" align="left" {...cell(CREAM, { padding: "24px 30px 26px" })}>{body}</td></tr>
                        {edge("ticket-end.png")}
                      </Table>
                    </td>
                  </tr>
                  <tr>
                    <td align="center" {...cell(ORANGE, { padding: "28px 22px 30px", borderRadius: "0 0 18px 18px" })}>
                      <Table>
                        <tr>
                          <td width="60" className="lit-hide" style={{ verticalAlign: "bottom" }}><Picture file="two/st-cup.png" w={50} h={57} /></td>
                          <td align="center">
                            <div style={{ fontFamily: EMAIL.titleFont, fontSize: "24px", lineHeight: "29px", fontWeight: 300, letterSpacing: "-0.4px", color: "#FFFFFF" }}>You can simply answer this email. A person reads it.</div>
                            <Gap h={10} />
                            <Picture file="two/sign.png" w={330} h={51} className="lit-sign" alt={`${COMPANY.founder.name}, founder`} />
                          </td>
                          <td width="70" className="lit-hide" style={{ verticalAlign: "top" }}><Picture file="two/st-dice.png" w={66} h={55} /></td>
                        </tr>
                      </Table>
                    </td>
                  </tr>
                  <tr><td className="lit-foot" align="center" style={{ padding: "26px 22px 0" }}>{footer}</td></tr>
                </Table>
              </td>
              {side("side-right.png")}
            </tr>
          </Table>
        </td>
      </tr>
    </Table>
  );
}

const THREE = LOOKS.three, OLIVE = "#4A4130";
/** LIT Template Three: blue ground with cream bars, a warm photo, condensed serif, wine red. */
function FrameThree({ brandLogo, eyebrow, title, intro, body, footer }: FrameProps) {
  const bar = <tr><td align="center" {...cell("#FCF9EA")}><Picture file="three/ticker-company.png" w={680} h={46} className="lit-full" alt="Logic Intelligence Technologies, Coimbatore" /></td></tr>;
  const photo = `${ART}/three/hero-mail.jpg`;
  return (
    <Table style={{ backgroundColor: THREE.ground }}>
      {bar}
      <tr>
        <td align="center" className="lit-edge" {...cell(THREE.ground, { padding: "30px 0 26px" })}>
          <Table width={600} className="lit-fluid" style={{ backgroundColor: THREE.paper, borderRadius: "16px" }}>
            <tr>
              <td {...old({ bgcolor: OLIVE, background: photo, height: "340" })} style={{ height: "340px", backgroundColor: OLIVE, backgroundImage: `url('${photo}')`, backgroundRepeat: "no-repeat", backgroundPosition: "right 33%", backgroundSize: "cover", borderRadius: "16px 16px 0 0", verticalAlign: "top" }}>
                <Table>
                  <tr>
                    <td align="left" style={{ padding: "18px 0 0 22px" }}><Brand brandLogo={brandLogo} caps style={{ fontFamily: EMAIL.titleFont, fontSize: "18px", color: "#FFFFFF" }} /></td>
                    <td align="right" className="lit-small" style={{ padding: "18px 22px 0 0" }}><SmallButton fill={THREE.paper} ink={THREE.strong} radius="9px" font={EMAIL.font} /></td>
                  </tr>
                </Table>
                <div className="lit-hero" style={{ maxWidth: "330px", padding: "62px 0 40px 26px" }}>
                  <div style={{ fontFamily: EMAIL.font, fontSize: "12px", lineHeight: "18px", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "#FFFFFF" }}>{eyebrow}</div>
                  <h1 className={titleClass(title)} style={{ margin: "10px 0 0 0", fontFamily: EMAIL.titleFont, ...titleSize(title, 40, 43), fontWeight: 400, letterSpacing: "-0.6px", color: "#FFFFFF", overflowWrap: "anywhere" }}>{title}</h1>
                  {intro ? <div style={{ marginTop: "14px", fontFamily: EMAIL.font, fontSize: "15px", lineHeight: "23px", color: "#FFFFFF" }}>{intro}</div> : null}
                </div>
              </td>
            </tr>
            <tr><td className="lit-page" align="left" {...cell(THREE.paper, { padding: "30px 34px 32px" })}>{body}</td></tr>
            <tr>
              <td align="center" {...cell(THREE.strong, { padding: "24px 26px 26px", borderRadius: "0 0 16px 16px" })}>
                <div style={{ fontFamily: EMAIL.titleFont, fontSize: "24px", lineHeight: "28px", color: "#FFFFFF" }}>Questions? Simply answer this email.</div>
              </td>
            </tr>
          </Table>
        </td>
      </tr>
      <tr><td align="center" {...cell(THREE.ground)}><Picture file="three/badge.png" w={118} h={118} alt={COMPANY.displayName} /></td></tr>
      <tr>
        <td align="center" className="lit-edge" {...cell(THREE.ground, { padding: "26px 0 30px" })}>
          <Table width={600} className="lit-fluid">
            <tr><td className="lit-foot" align="center" {...cell(THREE.paper, { padding: "28px 28px 26px", borderRadius: "16px" })}>{footer}</td></tr>
          </Table>
        </td>
      </tr>
      {bar}
    </Table>
  );
}

const FOUR = LOOKS.four;
/** LIT Template Four: brown ground, blue bar, envelope with stamp, serif with brackets above. */
function FrameFour({ design, brandLogo, eyebrow, title, intro, body, footer }: FrameProps) {
  const key = design === "verification" || design === "security";
  return (
    <Table style={{ backgroundColor: FOUR.ground }}>
      <tr>
        <td align="center" className="lit-edge" {...cell(FOUR.ground, { padding: "30px 0 34px" })}>
          <Table width={620} className="lit-fluid" style={{ backgroundColor: FOUR.paper, borderRadius: "16px" }}>
            <tr>
              <td {...cell(FOUR.step, { padding: "11px 18px", borderRadius: "16px 16px 0 0" })}>
                <Table>
                  <tr>
                    <td align="left"><Brand brandLogo={brandLogo} style={{ fontFamily: EMAIL.titleFont, fontStyle: "italic", fontSize: "18px", letterSpacing: "-0.3px", color: FOUR.strong }} /></td>
                    <td align="center" className="lit-hide"><Nav style={{ fontFamily: EMAIL.font, fontSize: "12px", textTransform: "uppercase", color: FOUR.strong }} /></td>
                    <td align="right" className="lit-small"><SmallButton fill="#FFFFFF" ink={FOUR.strong} radius="9px" font={EMAIL.font} /></td>
                  </tr>
                </Table>
              </td>
            </tr>
            <tr>
              <td {...cell("#FCFBF9")}>
                <Table>
                  <tr>
                    <td className="lit-stack lit-pad" width="350" align="left" style={{ width: "350px", padding: "34px 0 32px 36px", verticalAlign: "middle" }}>
                      <div style={{ fontFamily: EMAIL.font, fontSize: "12px", lineHeight: "18px", textTransform: "uppercase", color: FOUR.strong }}>({eyebrow})</div>
                      <h1 className={titleClass(title)} style={{ margin: "8px 0 0 0", fontFamily: EMAIL.titleFont, ...titleSize(title, 37, 40), fontWeight: 400, letterSpacing: "-0.5px", color: FOUR.strong, overflowWrap: "anywhere" }}>{title}</h1>
                      {intro ? <div style={{ marginTop: "12px", fontFamily: EMAIL.font, fontSize: "15px", lineHeight: "23px", color: FOUR.text }}>{intro}</div> : null}
                    </td>
                    <td className="lit-stack lit-center lit-art" width="270" align="center" style={{ width: "270px", padding: "20px 14px 20px 0", verticalAlign: "middle" }}><Picture file={`four/${key ? "mail-key" : "mail-note"}.png`} w={238} h={187} /></td>
                  </tr>
                </Table>
              </td>
            </tr>
            <tr><td {...cell("#F3ECE4")}><Picture file="four/ticker-company.png" w={620} h={26} className="lit-wide" alt="" /></td></tr>
            <tr><td className="lit-page" align="left" {...cell(FOUR.paper, { padding: "32px 44px 34px" })}>{body}</td></tr>
            <tr><td className="lit-foot" align="center" {...cell("#F5EAE4", { padding: "30px 30px 28px", borderRadius: "0 0 16px 16px" })}>{footer}</td></tr>
          </Table>
        </td>
      </tr>
    </Table>
  );
}

export const FRAMES: Record<EmailLook, (props: FrameProps) => React.JSX.Element> = { two: FrameTwo, three: FrameThree, four: FrameFour };

/** What a phone changes: one column, smaller titles, no side strips. */
export const FRAME_CSS = `
          @media only screen and (max-width: 660px) {
            .lit-hide { display: none !important; }
            .lit-fluid { width: 100% !important; }
            .lit-edge { padding-left: 10px !important; padding-right: 10px !important; }
            .lit-stack { display: block !important; width: auto !important; box-sizing: border-box; }
            .lit-pad { padding: 24px 20px 6px 20px !important; }
            .lit-center { text-align: center !important; }
            .lit-art { padding: 8px 14px 22px 14px !important; }
            .lit-art img { width: 200px !important; }
            .lit-wide { width: calc(100vw - 20px) !important; }
            .lit-full { width: 100vw !important; }
            .lit-sign, .lit-hand { width: 250px !important; }
            .lit-page { padding: 24px 18px 26px 18px !important; }
            .lit-foot { padding-left: 14px !important; padding-right: 14px !important; }
            .lit-hero { max-width: none !important; padding: 40px 20px 34px 20px !important; }
            .lit-title { font-size: 31px !important; line-height: 35px !important; }
            .lit-title-name { font-size: 20px !important; line-height: 26px !important; }
          }
          @media only screen and (max-width: 430px) {
            .lit-logo, .lit-logobox { width: 44px !important; min-width: 44px !important; height: auto !important; }
            .lit-wordmark { font-size: 13px !important; padding-left: 8px !important; }
            .lit-caps { text-transform: none !important; }
            .lit-name { font-size: 18px !important; }
          }
          @media only screen and (max-width: 385px) {
            .lit-small { display: none !important; }
            .lit-title-name { font-size: 18px !important; line-height: 24px !important; }
            .lit-name { font-size: 16px !important; }
          }
          @media only screen and (max-width: 335px) {
            .lit-title-name { font-size: 15.5px !important; }
            .lit-value { font-size: 13px !important; }
            .lit-page { padding-left: 14px !important; padding-right: 14px !important; }
          }`;
