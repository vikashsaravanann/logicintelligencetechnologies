import { Section, Img, Text } from "@react-email/components";
import * as React from "react";
import { EMAIL } from "./email-styles";
import type { EmailDesign } from "./email-design";

interface EmailHeaderProps {
  subBrand?: string;
  design?: EmailDesign;
}

/** White header: round LIT logo beside the company name in royal blue, centred. */
export const EmailHeader = ({ subBrand }: EmailHeaderProps) => {
  return (
    <Section className="ref-header" style={header}>
      <table role="presentation" cellPadding={0} cellSpacing={0} align="center" style={{ margin: "0 auto" }}>
        <tbody>
          <tr>
            <td style={{ verticalAlign: "middle", paddingRight: "10px" }}>
              <Img src={EMAIL.logoUrl} alt="" width="36" height="36" style={logo} />
            </td>
            <td style={{ verticalAlign: "middle" }}>
              <Text className="ref-brand-name" style={brand}>{EMAIL.company}</Text>
            </td>
          </tr>
        </tbody>
      </table>
      {subBrand ? <Text style={subBrandStyle}>{subBrand}</Text> : null}
    </Section>
  );
};

const header = {
  padding: "20px 24px",
  textAlign: "center" as const,
  backgroundColor: "#FFFFFF",
};

const logo = {
  display: "block",
  borderRadius: "50%",
  width: "36px",
  height: "36px",
};

const brand = {
  color: EMAIL.colors.blue,
  fontSize: "17px",
  fontWeight: "600" as const,
  lineHeight: "22px",
  margin: 0,
  letterSpacing: "-0.01em",
  whiteSpace: "nowrap" as const,
  fontFamily: EMAIL.fontSans,
};

const subBrandStyle = {
  color: EMAIL.colors.coral,
  fontSize: "11px",
  fontWeight: "600" as const,
  lineHeight: "16px",
  margin: "6px auto 0 auto",
  letterSpacing: "0.08em",
  textTransform: "uppercase" as const,
  fontFamily: EMAIL.fontSans,
  textAlign: "center" as const,
};

export default EmailHeader;
