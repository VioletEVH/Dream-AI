import { estimateCredits, CHARS_PER_TOKEN, describeCost } from "./pricing";
export const calculateCreditsMeta = ({
    model,
    promptTokens,
    completionTokens,
    isEstimated = false,
}) => {
    return describeCost({
        model,
        promptTokens: promptTokens,
        completionTokens: completionTokens,
        credits: estimateCredits({ model, promptTokens, completionTokens }),
        estimated: isEstimated,
    });
};
