# first
## documentation
first = 0
same : U64
same = 1
other : U64
different = 2
commented : U64
# one
## two
commented = 3
unsigned = 4
Owner := [].{
  inferred : _
  inferred = 5
  signature_only : _
  other : U64
  # comment
  different = 6
  unsigned = 7
  Nested :: [].{
    leaf = 8
  }
  function = |arg| {
    Local : a
    local : U64
    local = arg
    local
  }
}
a.Eq : where [a.is_eq : a, a -> Bool]
