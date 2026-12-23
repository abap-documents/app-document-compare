CLASS ltcl_test DEFINITION FINAL FOR TESTING DURATION SHORT RISK LEVEL HARMLESS.
  PRIVATE SECTION.
    METHODS scenario FOR TESTING.
ENDCLASS.
CLASS ltcl_test IMPLEMENTATION.
  METHOD scenario.
    cl_abap_unit_assert=>assert_false( zabapdoc_cl_adoc_compare=>matches( expected = '16.05' actual = '116.05' ) ).
    cl_abap_unit_assert=>assert_true( zabapdoc_cl_adoc_compare=>matches(
      expected = '16.05' actual = '16.06' tolerance = '0.01' ) ).
  ENDMETHOD.
ENDCLASS.
