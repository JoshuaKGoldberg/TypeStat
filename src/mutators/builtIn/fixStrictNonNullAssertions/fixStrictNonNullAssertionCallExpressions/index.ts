import { combineMutations, MultipleMutations, Mutation } from "automutate";
import ts from "typescript";

import { isTypeFlagSetRecursively } from "../../../../mutations/collecting/flags.js";
import { createNonNullAssertion } from "../../../../mutations/typeMutating/createNonNullAssertion.js";
import {
	FileMutationsRequest,
	FileMutator,
} from "../../../../shared/fileMutator.js";
import { getValueDeclarationOfFunction } from "../../../../shared/functionTypes.js";
import {
	getParentOfKind,
	getVariableInitializerForExpression,
} from "../../../../shared/nodes.js";
import { isNullOrUndefinedMissingBetween } from "../../../../shared/nodeTypes.js";
import { getTypeAtLocationIfNotError } from "../../../../shared/types.js";
import { collectMutationsFromNodes } from "../../../collectMutationsFromNodes.js";

export const fixStrictNonNullAssertionCallExpressions: FileMutator = (
	request: FileMutationsRequest,
): readonly Mutation[] => {
	return collectMutationsFromNodes(
		request,
		isVisitableCallExpression,
		visitCallExpression,
	);
};

const isVisitableCallExpression = (node: ts.Node): node is ts.CallExpression =>
	ts.isCallExpression(node) &&
	// We can quickly ignore any calls without arguments
	node.arguments.length !== 0;

const visitCallExpression = (
	node: ts.CallExpression,
	request: FileMutationsRequest,
): MultipleMutations | undefined => {
	// Collect the declared type of the function-like being called
	const functionLikeValueDeclaration = getValueDeclarationOfFunction(
		request,
		node.expression,
	);
	if (functionLikeValueDeclaration === undefined) {
		return undefined;
	}

	// Collect mutations for each argument as needed
	const argumentMutations = collectArgumentMutations(
		request,
		node,
		functionLikeValueDeclaration,
	);
	if (argumentMutations.length === 0) {
		return undefined;
	}

	return combineMutations(...argumentMutations);
};

const collectArgumentMutations = (
	request: FileMutationsRequest,
	callingNode: ts.CallExpression,
	functionLikeValueDeclaration: ts.SignatureDeclaration,
): readonly Mutation[] => {
	const mutations: Mutation[] = [];
	const { parameters } = functionLikeValueDeclaration;
	const restChecker = parameters.at(-1)?.dotDotDotToken
		? request.services.program.getTypeChecker()
		: undefined;
	const visitableArguments = restChecker
		? callingNode.arguments.length
		: Math.min(callingNode.arguments.length, parameters.length);

	// Check the types of each argument being passed in against the declared parameter type
	for (let i = 0; i < visitableArguments; i += 1) {
		const argument = callingNode.arguments[i];
		if (restChecker && ts.isSpreadElement(argument)) {
			continue;
		}

		// The call provides the expected element type at each rest argument's position.
		const typeOfParameter = restChecker
			? restChecker.getContextualType(argument)
			: getTypeAtLocationIfNotError(request, parameters[i]);
		if (
			typeOfParameter === undefined ||
			isTypeFlagSetRecursively(typeOfParameter, ts.TypeFlags.Any)
		) {
			continue;
		}

		const typeOfArgument = getTypeAtLocationIfNotError(request, argument);
		if (typeOfArgument === undefined) {
			continue;
		}

		const needsAssertion = restChecker
			? !restChecker.isTypeAssignableTo(typeOfArgument, typeOfParameter) &&
				restChecker.isTypeAssignableTo(
					restChecker.getNonNullableType(typeOfArgument),
					typeOfParameter,
				)
			: isNullOrUndefinedMissingBetween(typeOfArgument, typeOfParameter);
		if (needsAssertion) {
			const argumentMutation = collectArgumentMutation(request, argument);
			if (argumentMutation !== undefined) {
				mutations.push(argumentMutation);
			}
		}
	}

	return mutations;
};

const collectArgumentMutation = (
	request: FileMutationsRequest,
	callingArgument: ts.Expression,
) => {
	// If the argument is a variable declared in the parent function, add the ! to the variable...
	if (ts.isIdentifier(callingArgument)) {
		const declaringVariableInitializer = getVariableInitializerForExpression(
			request,
			callingArgument,
			getParentOfKind(callingArgument, isFunctionBodyOrBlock),
		);
		if (declaringVariableInitializer !== undefined) {
			// ...if the variable doesn't already have a ! after its initial value
			return ts.isNonNullExpression(declaringVariableInitializer)
				? undefined
				: createNonNullAssertion(request, declaringVariableInitializer);
		}
	}

	// Otherwise add the ! at the calling site's argument
	return createNonNullAssertion(request, callingArgument);
};

const isFunctionBodyOrBlock = (
	node: ts.Node,
): node is ts.Block | ts.FunctionLikeDeclaration | ts.SourceFile =>
	ts.isFunctionLike(node) || ts.isBlock(node) || ts.isSourceFile(node);
