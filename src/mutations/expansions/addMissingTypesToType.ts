import { TextInsertMutation } from "automutate";
import ts from "typescript";

import { FileMutationsRequest } from "../../shared/fileMutator.js";
import { printNewLine } from "../../shared/printing/newlines.js";
import { printNamedTypeSummary } from "../../shared/printing/nodePrinting.js";
import { TypeSummariesByName } from "./summarization.js";

/**
 * Adds new named type properties to a declaration that is missing them.
 */
export const addMissingTypesToType = (
	request: FileMutationsRequest,
	node: ts.InterfaceDeclaration | ts.TypeLiteralNode,
	missingTypes: TypeSummariesByName,
): TextInsertMutation | undefined => {
	let insertion = "";

	for (const [name, summary] of missingTypes) {
		insertion += printNamedTypeSummary(request, node, name, summary);
	}

	if (!insertion) {
		return undefined;
	}

	let begin = node.end - 1;
	const lastMember = node.members.at(-1);
	if (lastMember) {
		// Keep trailing comments with the last member and indentation with the brace.
		const text = node.getSourceFile().text;
		while (begin > lastMember.end && /[ \t]/u.test(text[begin - 1])) {
			begin -= 1;
		}
		if (!/[\r\n]/u.test(text[begin - 1])) {
			insertion =
				printNewLine(request.options.parsedTsConfig.options) + insertion;
		}
	}

	return {
		insertion,
		range: { begin },
		type: "text-insert",
	};
};
