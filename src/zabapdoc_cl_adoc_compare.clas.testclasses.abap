CLASS ltcl_test DEFINITION FINAL FOR TESTING DURATION SHORT RISK LEVEL HARMLESS.
  PRIVATE SECTION.
    METHODS scenario FOR TESTING.
    METHODS without_tolerance FOR TESTING.
    METHODS tolerance_in_both_directions FOR TESTING.
    METHODS opposite_signs FOR TESTING.
    METHODS negative_tolerance FOR TESTING.
ENDCLASS.

CLASS ltcl_test IMPLEMENTATION.
  METHOD scenario.
    cl_abap_unit_assert=>assert_false( zabapdoc_cl_adoc_compare=>matches(
      expected = '16.05'
      actual   = '116.05' ) ).
    cl_abap_unit_assert=>assert_true( zabapdoc_cl_adoc_compare=>matches(
      expected  = '16.05'
      actual    = '16.06'
      tolerance = '0.01' ) ).
  ENDMETHOD.

  METHOD without_tolerance.
    cl_abap_unit_assert=>assert_true( zabapdoc_cl_adoc_compare=>matches(
      expected = '16.05'
      actual   = '16.05' ) ).
    cl_abap_unit_assert=>assert_false( zabapdoc_cl_adoc_compare=>matches(
      expected = '16.05'
      actual   = '16.06' ) ).
  ENDMETHOD.

  METHOD tolerance_in_both_directions.
    cl_abap_unit_assert=>assert_true( zabapdoc_cl_adoc_compare=>matches(
      expected  = '16.06'
      actual    = '16.05'
      tolerance = '0.01' ) ).
    cl_abap_unit_assert=>assert_false( zabapdoc_cl_adoc_compare=>matches(
      expected  = '16.07'
      actual    = '16.05'
      tolerance = '0.01' ) ).
  ENDMETHOD.

  METHOD opposite_signs.
    cl_abap_unit_assert=>assert_false( zabapdoc_cl_adoc_compare=>matches(
      expected  = '5.00'
      actual    = '-5.00'
      tolerance = '9.99' ) ).
    cl_abap_unit_assert=>assert_true( zabapdoc_cl_adoc_compare=>matches(
      expected  = '5.00'
      actual    = '-5.00'
      tolerance = '10.00' ) ).
  ENDMETHOD.

  METHOD negative_tolerance.
    cl_abap_unit_assert=>assert_false( zabapdoc_cl_adoc_compare=>matches(
      expected  = '16.05'
      actual    = '16.05'
      tolerance = '-0.01' ) ).
  ENDMETHOD.
ENDCLASS.
