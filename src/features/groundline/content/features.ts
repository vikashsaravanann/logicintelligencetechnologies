export type FeatureDetail = {
  slug: string;
  title: string;
  summary: string;
  status: "Available" | "Available · MOCK demo" | "Available · restricted preview" | "Planned";
  whatItDoes: string;
  howItWorks: string[];
  limits: string[];
  nextStep: { label: string; href: string };
};

export const features: FeatureDetail[] = [
  {
    slug: "camera-capture", title: "Camera capture", summary: "Choose when to open the camera and capture a still for Groundline Studio.", status: "Available",
    whatItDoes: "Camera capture lets you photograph a physical label from the Studio. Groundline waits for your action before requesting access; opening the page does not start the camera.",
    howItWorks: ["Press Start camera and respond to the browser permission prompt.", "Frame the item in the preview and capture one still image.", "Review the captured image, retake it, or remove it before analysis."],
    limits: ["Camera access depends on browser permission and a secure browser context.", "A still capture is submitted only when you choose Analyze. The camera is not a continuous stream to the AI service."], nextStep: { label: "Open Studio", href: "/groundline/studio" },
  },
  {
    slug: "image-upload", title: "Image upload", summary: "Use an existing PNG, JPEG, or WebP image when a camera is unavailable or inconvenient.", status: "Available",
    whatItDoes: "Upload is the alternative input path for a chosen image. The client prepares the image and the API independently checks the submitted bytes and constraints.",
    howItWorks: ["Choose an image from your device.", "Groundline checks supported image types and size limits, then prepares a bounded image for submission.", "Preview the selected image and remove or replace it before you submit."],
    limits: ["Use images you have the right to share and avoid including unrelated sensitive information.", "The current application does not provide a database-backed image library."], nextStep: { label: "Open Studio", href: "/groundline/studio" },
  },
  {
    slug: "typed-objectives", title: "Your typed objective", summary: "Tell Groundline what you want to learn from the selected image.", status: "Available",
    whatItDoes: "The objective gives image analysis a clear task, such as asking for a model number or identifying which visible field is missing.",
    howItWorks: ["Enter a short, specific goal in the Studio composer.", "Groundline sends the objective with the selected image when you submit.", "The returned information is presented for your review."],
    limits: ["The current objective is bounded in length and is not a command to perform external actions.", "Do not enter passwords, payment details, or other secrets."], nextStep: { label: "Open Studio", href: "/groundline/studio" },
  },
  {
    slug: "visible-fact-extraction", title: "Visible fact extraction", summary: "Turn information visible in an image into structured fields that are easier to inspect.", status: "Available",
    whatItDoes: "Groundline sends your image and objective to a vision AI model on Logic Intelligence Technologies' servers and returns the visible details as structured fields for you to review.",
    howItWorks: ["The server checks the image type, size and objective.", "A vision model reads only the details relevant to your objective.", "The Studio shows each field with a confidence value for you to check."],
    limits: ["Requests are rate-limited to keep the service fair for everyone.", "A model can omit or misread text; verify every field against the image."], nextStep: { label: "Read how it works", href: "/groundline/how-it-works" },
  },
  {
    slug: "human-review", title: "Human review and correction", summary: "Inspect extracted fields and keep yourself responsible for deciding what to use.", status: "Available",
    whatItDoes: "The Studio presents analysis as information to check. Review controls let you correct or confirm individual extracted fields before you rely on them elsewhere.",
    howItWorks: ["Compare each returned field with the original image.", "Edit or confirm the field in the Studio.", "Use the corrected information only for a purpose you approve."],
    limits: ["Groundline does not currently submit forms, make purchases, or carry out other external transactions.", "A complete approval timeline is a planned capability."], nextStep: { label: "Open Studio", href: "/groundline/studio" },
  },
  {
    slug: "source-labeling", title: "Source and mode labels", summary: "See whether an analysis is a sample fixture or an actual model result.", status: "Available",
    whatItDoes: "Source labels communicate the provenance of a response so a fixture is not mistaken for an actual model call.",
    howItWorks: ["The server records which model produced each result.", "The Studio shows a LIVE label with the model name for real results.", "The homepage example is marked SAMPLE · MOCK and makes no model request."],
    limits: ["A LIVE label means that a provider returned the specific result; it is not a guarantee that the result is correct.", "Sample examples are always labelled MOCK."], nextStep: { label: "Review the safety approach", href: "/groundline#safety" },
  },
  {
    slug: "credential-safety", title: "Backend-only provider credentials", summary: "Keep model-provider credentials on the API server rather than in browser code.", status: "Available",
    whatItDoes: "Model-provider keys stay on Logic Intelligence Technologies' servers. The browser never holds or sees a provider key.",
    howItWorks: ["The browser calls Groundline on logicintelligencetechnologies.in, never a model provider directly.", "The server attaches credentials only in its own request to the model.", "Results come back without any credential."],
    limits: ["Credential isolation does not by itself protect a paid endpoint from abuse, so every request is also rate-limited.", "Images are processed for the request and are not stored by Groundline."], nextStep: { label: "Read the security page", href: "/security" },
  },
  {
    slug: "visual-grounding", title: "Visual region grounding", summary: "Outline the exact object region on your image, so you can confirm Groundline looked at the right thing.", status: "Planned",
    whatItDoes: "Visual grounding will outline the exact object region on your image, so you can confirm Groundline is looking at the right thing. It is planned and not part of the Studio yet.",
    howItWorks: ["Complete image analysis, then review or edit the suggested object phrase.", "Ask Groundline to outline that object on the same image.", "Confirm or reject the outlined region."],
    limits: ["Not available yet.", "An outlined object will not by itself verify nearby extracted text."], nextStep: { label: "Open Studio", href: "/groundline/studio" },
  },
];
