import React from "react";
import type { Metadata } from "next";
import { LegalFrame, LegalSection, LegalList, LegalLink } from "@/components/legal/LegalFrame";
import { COMPANY } from "@/config/company";

export const metadata: Metadata = {
  title: "AI Transparency and Disclaimer | Logic Intelligence Technologies",
  description:
    "Where Logic Intelligence Technologies uses AI, which kinds of models answer, what is learned from chats, and the limits of AI answers.",
  alternates: { canonical: "/ai-transparency" },
};

const NAME = COMPANY.nameOnOneLine;

export default function AiTransparencyPage() {
  return (
    <LegalFrame eyebrow="Responsible AI" title="AI Transparency and Disclaimer" description="Which AI we use, what happens to your data and what you can rely on.">
      <LegalSection title="1. Where we use AI">
        <LegalList
          items={[
            <><strong>Logic Super Intelligence</strong> (<LegalLink href="/logic/new">open it</LegalLink>): a chat assistant for signed-in users. The round button at the bottom right of our website opens it.</>,
            <><strong>Our assistant</strong> answers messages on WhatsApp, Instagram and Telegram. A person can take over.</>,
            <><strong>Groundline</strong> (<LegalLink href="/groundline">open it</LegalLink>): reads visible facts from a picture for the goal you type.</>,
            <><strong>Logic Voice</strong> (<LegalLink href="/logicvoice">about it</LegalLink>): speech and request understanding, set up for each client.</>,
            <><strong>Client projects</strong>: chatbots and AI agents that we build for clients, under each agreement.</>,
          ]}
        />
      </LegalSection>

      <LegalSection title="2. Which models answer">
        <p>
          {NAME} mainly uses open-weight language models that computing providers run for us. The exact model changes when better ones come out. Logic Super
          Intelligence shows which of its models answered.
        </p>
        <p>
          In Logic Super Intelligence you can add your own key of an AI provider. When you choose such a model, your messages go from our server to that
          provider, and its terms and privacy policy apply.
        </p>
      </LegalSection>

      <LegalSection title="3. What happens to your data">
        <LegalList
          items={[
            "A model receives what it needs to answer: your message, recent parts of the conversation and, in Logic Super Intelligence, your preferences and attached files.",
            "We do not sell your chats, pictures or voice.",
            "A picture sent to Groundline is not stored by Groundline after the answer.",
            "In Logic Super Intelligence you can stop saving new chats, delete them and export your data in Settings › Logic history.",
          ]}
        />
      </LegalSection>

      <LegalSection title="4. What our AI learns from">
        <p>From 1 January 2027 our assistant learns from finished chats on WhatsApp, Instagram and Telegram, to answer better.</p>
        <LegalList
          items={[
            "A program first removes names, numbers, addresses, passwords and other personal data. A program can miss something.",
            "Talks inside client projects and documents are never used.",
            "You are told in the first answer. The words “stop learning” switch it off for your chat, and “start learning” switches it on again. After “forget this” we do not learn from what you have written so far.",
            "We do not sell this data or give it to others for their own use, and no model of another company is trained with it.",
          ]}
        />
        <p>
          Logic Super Intelligence for signed-in users keeps its own rule: your chats and the text of attached files train our own models only if you turn on
          “Use my chats to improve Logic Super Intelligence” in Settings. It is off at first, personal data is removed first and you can turn it off again.
          A box on a reply rating, if you tick it, lets us review that conversation; a reply you rate as good may then be used as an example. Replies made
          with your own provider key are not used for training.
        </p>
      </LegalSection>

      <LegalSection title="5. Limits of AI answers">
        <p>AI can be wrong, out of date or incomplete, and can sound sure when it is wrong. Check important information.</p>
        <p>
          AI answers are not legal, medical, financial, tax or other professional advice. Prices and times that an assistant names are estimates. A written
          quotation or agreement from {NAME} is what counts.
        </p>
      </LegalSection>

      <LegalSection title="6. People stay in charge">
        <p>
          Groundline only reads and does not act on other websites. Logic Voice is designed to ask before an action that changes data. Our AI refuses some
          requests, and limits protect the service. Our <LegalLink href="/acceptable-use">Acceptable Use Policy</LegalLink> lists what is not allowed.
        </p>
      </LegalSection>

      <LegalSection title="7. Feedback and concerns">
        <p>
          Rate replies with the thumb buttons in Logic Super Intelligence. For anything else, including an answer you find harmful, write to{" "}
          <LegalLink href={`mailto:${COMPANY.email}`}>{COMPANY.email}</LegalLink>.
        </p>
      </LegalSection>
    </LegalFrame>
  );
}
