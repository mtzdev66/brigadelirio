import { defineField, defineType } from "sanity";

export default defineType({
	name: "product",
	title: "Produto",
	type: "document",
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
