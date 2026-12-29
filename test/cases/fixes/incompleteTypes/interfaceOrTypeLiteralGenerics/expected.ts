(function () {
	type Values = {
		alreadyDeclared: boolean;
laterAssigned?: boolean;
initiallyThere?: boolean;
	};

	class Container<T> {
		constructor(public values: T) {}
	}

	new Container<Values>({
		alreadyDeclared: true,
		initiallyThere: true,
	}).values.laterAssigned = true;

	type Inline = { value: number
newProp?: boolean;
 };
	new Container<Inline>({ value: 1, newProp: true });
})();
