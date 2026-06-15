package com.example.back_end.dto;

public class UpdateIndemnisationRequest {
    private Double finalIndemnificationAmount;
    private String currency;
    private Boolean indemnificationApproved;

    public Double getFinalIndemnificationAmount() {
        return finalIndemnificationAmount;
    }

    public void setFinalIndemnificationAmount(Double finalIndemnificationAmount) {
        this.finalIndemnificationAmount = finalIndemnificationAmount;
    }

    public String getCurrency() {
        return currency;
    }

    public void setCurrency(String currency) {
        this.currency = currency;
    }

    public Boolean getIndemnificationApproved() {
        return indemnificationApproved;
    }

    public void setIndemnificationApproved(Boolean indemnificationApproved) {
        this.indemnificationApproved = indemnificationApproved;
    }
}