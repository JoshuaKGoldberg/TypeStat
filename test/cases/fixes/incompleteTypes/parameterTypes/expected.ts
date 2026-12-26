(function () {
	function takesNumber(one) {}
	takesNumber(1);

	function takesStringThenBoolean(one, two) {}
	takesStringThenBoolean("abc", true);

	function takesStringOrBoolean(one) {}
	function passesStringOrBoolean(input: string | boolean) {
		takesStringOrBoolean(input);
	}

	function setValue(key: string, value: number | string | boolean) {}
	setValue("count", 1);
	setValue("label", "ready");
	setValue("enabled", true);

	function takesAny(input: any = {}) {}
})();
