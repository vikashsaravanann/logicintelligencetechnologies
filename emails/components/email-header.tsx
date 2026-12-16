import { Section, Img, Text } from "@react-email/components";
import * as React from "react";
import { EMAIL } from "./email-styles";
import type { EmailDesign } from "./email-design";

interface EmailHeaderProps {
  subBrand?: string;
  design?: EmailDesign;
}

/** White header: the round LIT logo centred, with LOGIC INTELLIGENCE TECHNOLOGIES in capitals underneath. */
// subBrand is accepted for older templates; the header shows the wordmark only.
export const EmailHeader = (_props: EmailHeaderProps) => {
  return (
    <Section className="ref-header" style={header}>
      <table role="presentation" cellPadding={0} cellSpacing={0} align="center" style={{ margin: "0 auto" }}>
        <tbody>
          <tr>
            <td align="center" style={{ textAlign: "center" }}>
              <Img src={EMAIL.logoUrl} alt="Logic Intelligence Technologies" width="48" height="48" style={logo} />
            </td>
          </tr>
          <tr>
            <td align="center" style={{ textAlign: "center", paddingTop: "10px" }}>
              <Text className="ref-brand-name" style={brand}>{EMAIL.companyFull}</Text>
            </td>
          </tr>
        </tbody>
      </table>
    </Section>
  );
};

const header = {
  padding: "22px 24px 18px",
  textAlign: "center" as const,
  backgroundColor: "#FFFFFF",
  borderBottom: `3px solid ${EMAIL.colors.sky}`,
};

const logo = {
  display: "block",
  margin: "0 auto",
  borderRadius: "50%",
  width: "48px",
  height: "48px",
};

const brand = {
  color: EMAIL.colors.text,
  fontSize: "15px",
  fontWeight: "700" as const,
  lineHeight: "20px",
  margin: 0,
  letterSpacing: "1.5px",
  textTransform: "uppercase" as const,
  fontFamily: EMAIL.fontSans,
};

export default EmailHeader;
