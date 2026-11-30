// CodeMirror, copyright (c) by Marijn Haverbeke and others
// Distributed under an MIT license: https://codemirror.net/LICENSE

(function() {
  var mode = CodeMirror.getMode({tabSize: 4, indentUnit: 2}, "lean4");
  function MT(name) { test.mode(name, mode, Array.prototype.slice.call(arguments, 1)); }

  MT("definition",
     "[keyword def] [def myFunction] [bracket (][variable x] [operator :] [variable Nat][bracket )] [operator :] [variable Nat] [operator :=] [variable x] [operator +] [number 1]");

  // Primes, subscripts, letterlike symbols and dotted names are all part of one identifier
  MT("identifiers",
     "[keyword theorem] [def add_zero'] [bracket (][variable n] [operator :] [variable ℕ][bracket )] [operator :] [variable x₁] [operator =] [variable Nat.succ]",
     "[keyword import] [variable Mathlib.Data.Nat.Basic]");

  MT("guillemetName",
     "[keyword def] [def «weird name»] [operator :=] [number 0]");

  MT("anonymousInstance",
     "[keyword instance] [operator :] [variable Inhabited] [variable Foo] [keyword where] [variable default] [operator :=] [bracket ⟨][number 0][bracket ⟩]");

  MT("binders",
     "[keyword example] [operator :] [keyword ∀] [variable α] [operator :] [builtin Type][operator ,] [variable α] [operator →] [variable α] [operator :=] [keyword fun] [variable a] [variable x] [operator =>] [variable x]",
     "[keyword λ] [variable x] [operator =>] [variable x]");

  MT("comments",
     "[variable x] [comment -- trailing]",
     "[comment /-- Doc /- nested -/ still comment -/] [variable y]");

  MT("multilineComment",
     "[comment /- one]",
     "[comment two -/] [variable z]");

  MT("strings",
     "[variable s!][string \"hi {x}\\n\"] [operator ++] [string \"multi]",
     "[string line\"] [operator ++] [string 'a'] [operator ++] [string '\\n']");

  MT("numbers",
     "[number 0x1F] [operator =] [number 31] [operator ∧] [number 1.5e3] [operator =] [number 0b101]");

  MT("commands",
     "[meta #eval] [variable myFunction] [number 5]",
     "[meta @[[][variable simp][bracket ]]] [keyword lemma] [def foo] [operator :=] [atom sorry]");
})();
