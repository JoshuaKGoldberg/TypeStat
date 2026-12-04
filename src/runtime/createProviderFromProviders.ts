import { MutationsWave } from "automutate";

import { TypeStatOptions } from "../options/types.js";
import { Provider, ProviderCreator } from "./types.js";

/**
 * Creates a provider that runs through a series of providers.
 * @param options Parsed runtime options for TypeStat.
 * @param providerCreators Creators of providers to return changes from, in order.
 * @returns Single provider equivalent to the given providers, in order.
 */
export const createProviderFromProviders = (
	options: TypeStatOptions,
	providerCreators: ProviderCreator[],
) => {
	let index = -1;
	let provider: Provider | undefined;

	const multiProvider = async (): Promise<MutationsWave> => {
		if (!provider) {
			for (index += 1; index < providerCreators.length; index += 1) {
				provider = providerCreators[index](options);

				if (provider) {
					break;
				}
			}

			if (!provider) {
				return { fileMutations: undefined };
			}
		}

		const results = await provider();
		options = results?.newOptions ?? options;
		const wave = results?.mutationsWave;
		if (wave?.fileMutations === undefined) {
			// A provider can finish without edits while later providers still have work.
			provider = undefined;
			return multiProvider();
		}

		return wave;
	};

	return multiProvider;
};
