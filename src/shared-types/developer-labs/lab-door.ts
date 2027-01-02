// The cookie that carries a lab pass to the server with each page.
export const labPassCookie = "gambit-lab-pass";

export type MessagesToLabDoor = {
  // Answered with null on a browser that no known player uses.
  askForLabPass: (onAnswer: (pass: string | null) => void) => void;
};
