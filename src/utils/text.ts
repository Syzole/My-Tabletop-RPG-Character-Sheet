export function capitalizeFirstLetter(text: string): string {
	if (!text) return text;
	return text.charAt(0).toUpperCase() + text.slice(1);
}

// Utility function to format the property keys
export function formatPropertyKey(key: string): string {
	if (key === "ac") return "AC";
	if (key === "dmg1") return "Damage";
	if (key === "dmg2") return "Damage (2 handed)";
	return camelCaseToTitleCase(key);
}

export const camelCaseToTitleCase = (str: string): string => {
	return str
		.replace(/([a-z])([A-Z])/g, "$1 $2") // Add space before uppercase letters
		.replace(/([A-Z])([A-Z][a-z])/g, "$1 $2") // Handle acronyms
		.replace(/([a-z])([0-9])/g, "$1 $2") // Add space before numbers
		.replace(/([0-9])([a-z])/g, "$1 $2") // Add space after numbers
		.replace(/([0-9])([A-Z])/g, "$1 $2") // Add space after numbers before uppercase letters
		.toLowerCase()
		.replace(/\b\w/g, (char) => char.toUpperCase()); // Capitalize first letter of each word
};
