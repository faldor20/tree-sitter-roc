value = 1
# <- variable.roc-special.definition
#     ^ operator.roc-special.assignment
(left, right) = pair
#^^^^ variable.roc-special.definition
#      ^^^^^ variable.roc-special.definition
A(item) = value
# ^^^^ variable.roc-special.definition
Animal := [Dog(Str)]
Dog.(pet) = value
# <- type
#    ^^^ variable.roc-special.definition
var $count = 0
#   ^^^^^^ variable.roc-special.definition
call = value?
#           ^ keyword.control.return.roc-special.try
mapped = value ? |err| Err(err)
#              ^ keyword.control.return.roc-special.try
result = crash "oops"
#        ^^^^^ keyword.control.exception
identity = |arg| arg
#          ^ punctuation.bracket.roc-special.lambda
constructed = Dog.("Fido")
#             ^^^ type
use = identity(value)
#     ^^^^^^^^ function.roc-special.call
record = {name: value}
#         ^^^^ variable.other.member.roc-special.declaration
access = record.name
#               ^^^^ variable.other.member
with_comma = (1, 2)
#              ^ punctuation.delimiter.roc-special.ordinary
