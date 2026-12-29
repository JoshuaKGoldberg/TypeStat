(function () {
	type Values = {
		alreadyDeclared: boolean;
	};

	class Container<T> {
		constructor(public values: T) {}
	}

	new Container<Values>({
		alreadyDeclared: true,
		initiallyThere: true,
	}).values.laterAssigned = true;

	type Inline = { value: number };
	new Container<Inline>({ value: 1, newProp: true });
})();
