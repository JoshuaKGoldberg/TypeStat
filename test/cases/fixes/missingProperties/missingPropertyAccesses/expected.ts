(function () {
	class Abc {
givenNumber: number;
givenNumberOrUndefined: number | undefined;
givenUndefined: undefined;
givenTwiceSame: number;
givenTwiceDifferent: number;
private _withGetterAndSetter: string;
		def() {
			this.givenNumber = 1;
			this.givenNumberOrUndefined = 1 as number | undefined;
			this.givenUndefined = undefined;

			this.givenTwiceSame = 1;
			this.givenTwiceSame = 1;

			this.givenTwiceDifferent = 1;
// @ts-expect-error -- TODO: Type 'undefined' is not assignable to type 'number'.
			this.givenTwiceDifferent = undefined;
		}

		set withGetterAndSetter(value: string) {
			this._withGetterAndSetter = value;
		}

		get withGetterAndSetter() {
			return this._withGetterAndSetter;
		}
	}

	class WaveTracker {
		#count = 0;

		reset() {
			this.#count = 0;
		}
	}
})();
