export function friendlyAnalyzeError(message: string): string {
  if (message.includes("insufficient_quota")) {
    return "Analysis is temporarily unavailable (API quota). Try again later or use the sample case.";
  }

  if (message.includes("OPENAI_API_KEY")) {
    return "Live analysis isn't set up on this server yet. Try the sample case instead.";
  }

  if (message.includes("File must be under")) {
    return "File is too large. Please upload a PDF or image under 10MB.";
  }

  if (message.includes("No file uploaded")) {
    return "Choose a PDF or image to analyze.";
  }

  if (message.length > 180) {
    return "Analysis failed. Try a clearer photo or PDF, or use the sample case.";
  }

  return message;
}
