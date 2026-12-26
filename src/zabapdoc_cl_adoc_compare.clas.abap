CLASS zabapdoc_cl_adoc_compare DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    TYPES ty_amount TYPE p LENGTH 12 DECIMALS 2.

    "! Compares two amounts of one currency.
    "! @parameter expected | Amount of the original
    "! @parameter actual | Amount of the revision
    "! @parameter tolerance | Largest accepted difference in either direction; a negative one accepts nothing
    "! @parameter ok | abap_true if the difference is within the tolerance
    CLASS-METHODS matches
      IMPORTING
        expected  TYPE ty_amount
        actual    TYPE ty_amount
        tolerance TYPE ty_amount DEFAULT 0
      RETURNING
        VALUE(ok) TYPE abap_bool.
ENDCLASS.

CLASS zabapdoc_cl_adoc_compare IMPLEMENTATION.
  METHOD matches.
    ok = xsdbool( abs( expected - actual ) <= tolerance ).
  ENDMETHOD.
ENDCLASS.
