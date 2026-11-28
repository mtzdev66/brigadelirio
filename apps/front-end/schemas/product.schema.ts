import { defineField, defineType } from "sanity";

const isPositiveNumber = (value: unknown): value is number =>
	typeof value === "number" && Number.isFinite(value) && value > 0;

const roundCurrency = (value: number): number =>
	Math.round((value + Number.EPSILON) * 100) / 100;

export default defineType({
	name: "product",
	title: "Produto",
	type: "document",
	fieldsets: [
		{
			name: "discount",
			title: "Promoção / Desconto",
			options: { collapsible: true, collapsed: true },
		},
	],
	fields: [
		defineField({
			name: "name",
			title: "Nome",
			type: "string",
			validation: (Rule) => Rule.required().max(80),
		}),
		defineField({
			name: "slug",
			title: "Slug",
			type: "slug",
			options: { source: "name", maxLength: 96 },
			validation: (Rule) => Rule.required(),
		}),
		defineField({
			name: "shortDescription",
			title: "Descrição curta",
			type: "string",
			validation: (Rule) => Rule.required().max(140),
		}),
		defineField({
			name: "description",
			title: "Descrição",
			type: "text",
			rows: 4,
			validation: (Rule) => Rule.required(),
		}),
		defineField({
			name: "price",
			title: "Preço (R$)",
			type: "number",
			validation: (Rule) => Rule.required().positive(),
		}),
		defineField({
			name: "discountType",
			title: "Tipo de desconto",
			type: "string",
			fieldset: "discount",
			options: {
				list: [
					{ title: "Percentual (%)", value: "percentage" },
					{ title: "Valor fixo (R$)", value: "value" },
				],
				layout: "radio",
			},
			description: "Deixe em branco para não aplicar desconto.",
			validation: (Rule) =>
				Rule.custom((value, context) => {
					if (value === undefined || value === null || value === "") {
						return true;
					}
					if (value !== "percentage" && value !== "value") {
						return "Escolha percentual ou valor fixo.";
					}

					const document = context.document;
					const discountValue = document?.discountValue;

					if (discountValue === undefined || discountValue === null) {
						return true;
					}

					if (!isPositiveNumber(discountValue)) {
						return "O valor do desconto deve ser um número positivo.";
					}

					if (value === "percentage") {
						return discountValue >= 100
							? "O desconto percentual deve ser menor que 100%."
							: true;
					}

					const price = document?.price;

					if (!isPositiveNumber(price)) {
						return "Defina um preço válido antes do desconto.";
					}

					return discountValue >= price
						? "O desconto deve ser menor que o preço do produto."
						: true;
				}),
		}),
		defineField({
			name: "discountValue",
			title: "Valor do desconto",
			type: "number",
			fieldset: "discount",
			description:
				"Percentual entre 0 e 100 ou valor fixo menor que o preço do produto.",
			validation: (Rule) =>
				Rule.custom((value, context) => {
					if (value === undefined || value === null) {
						return true;
					}

					if (!isPositiveNumber(value)) {
						return "O desconto deve ser um número positivo.";
					}

					const document = context.document;
					const discountType = document?.discountType;

					if (
						discountType === undefined ||
						discountType === null ||
						discountType === ""
					) {
						return "Escolha o tipo de desconto antes de informar o valor.";
					}

					const price = document?.price;

					if (discountType === "percentage") {
						if (value >= 100) {
							return "O desconto percentual deve ser menor que 100%.";
						}
						if (!isPositiveNumber(price)) {
							return "Defina um preço válido antes do desconto.";
						}
						const finalPrice = roundCurrency(price * (1 - value / 100));
						return finalPrice <= 0
							? "O desconto deve deixar um preço final positivo."
							: true;
					}

					if (discountType === "value") {
						if (!isPositiveNumber(price)) {
							return "Defina um preço válido antes do desconto.";
						}
						return value >= price
							? "O desconto deve ser menor que o preço do produto."
							: true;
					}

					return true;
				}),
		}),
		defineField({
			name: "image",
			title: "Imagem",
			type: "image",
			options: { hotspot: true },
			fields: [
				defineField({
					name: "alt",
					title: "Texto alternativo",
					type: "string",
					validation: (Rule) => Rule.required(),
				}),
			],
			validation: (Rule) => Rule.required(),
		}),
		defineField({
			name: "flavors",
			title: "Sabores",
			type: "array",
			of: [{ type: "string" }],
			options: { layout: "tags" },
		}),
		defineField({
			name: "badge",
			title: "Selo",
			type: "string",
			options: {
				list: ["Mais pedido", "Especial", "Para presentear", "Sob medida"],
			},
		}),
		defineField({
			name: "isFeatured",
			title: "Destaque",
			type: "boolean",
			initialValue: false,
		}),
		defineField({
			name: "availableForInquiry",
			title: "Disponível para pedidos",
			type: "boolean",
			description:
				"Desative para indicar que o produto está indisponível no momento.",
			initialValue: true,
		}),
		defineField({
			name: "order",
			title: "Ordem",
			type: "number",
			description: "Menor aparece primeiro",
		}),
	],
	orderings: [
		{
			title: "Ordem manual",
			name: "orderAsc",
			by: [{ field: "order", direction: "asc" }],
		},
	],
	preview: {
		select: { title: "name", subtitle: "shortDescription", media: "image" },
	},
});
