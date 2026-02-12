export enum Action {
  NEXT_QUESTION,
  SKIP_COUNTDOWN,
  GO_TO_ANSWER,
  GO_TO_FINAL_RESULTS,
  END,
}

export const authNameValidRegex: RegExp = /^[a-zA-Z\s\-']+$/;
export const authPasswordRegex: RegExp = /(?=.*\d)(?=.*[a-zA-Z])/;
export const quizNameValidRegex: RegExp = /^[a-zA-Z0-9 ]*$/;
export const urlFormatValidRegex: RegExp = /^https?:\/\//i;
export const urlFiletypeValidRegex: RegExp = /\.(jpg|jpeg|png)$/i;
export const randomPlayerNameRegex: RegExp = /[a-zA-Z]{5}\d{3}/;
export const playerNameRegex: RegExp = /[a-zA-Z0-9 ]+/;
export const validExtensionRegex: RegExp = /\.(jpg|jpeg|png)$/i;
export const validProtocolRegex: RegExp = /^https?:\/\//i;
