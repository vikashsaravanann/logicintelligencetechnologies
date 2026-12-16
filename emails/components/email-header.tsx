import { Section, Img, Text } from "@react-email/components";
import * as React from "react";
import { EMAIL } from "./email-styles";
import type { EmailDesign } from "./email-design";

interface EmailHeaderProps {
  subBrand?: string;
  design?: EmailDesign;
}

/** White header: round LIT logo beside the company name in royal blue, centred. */
// subBrand is accepted for older templates; the header shows the wordmark only, like the reference.
export const EmailHeader = (_props: EmailHeaderProps) => {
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


export default EmailHeader;
