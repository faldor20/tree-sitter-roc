Alias : U64

Opaque :: [].{
    method = |x| x
}

Nominal := [A, B]

run = |x| helper(x)
helper = |x| List.len(x)
piped = |x| x.helper()
