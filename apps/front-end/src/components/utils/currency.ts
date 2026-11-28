const BRL_FORMATTER = new Intl.NumberFormat("pt-BR", {
	style: "currency",
	currency: "BRL",
});

export const formatBRL = (value: number) => {
	return BRL_FORMATTER.formatToParts(value);
};

export const formatBRLString = (value: number) => {
	return BRL_FORMATTER.format(value);
};
