// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract RentalContract {
    struct RentalAgreement {
        uint id;
        address owner;
        address renter;
        string machineId;
        uint startDate;
        uint endDate;
        bool isActive;
        uint rate;
    }

    mapping(uint => RentalAgreement) public agreements;
    uint public nextAgreementId;

    event AgreementCreated(uint id, address owner, address renter, string machineId, uint startDate, uint endDate, uint rate);
    event AgreementTerminated(uint id);

    function createAgreement(
        address _renter,
        string memory _machineId,
        uint _startDate,
        uint _endDate,
        uint _rate
    ) public {
        require(_startDate < _endDate, "Start date must be before end date");
        require(_rate > 0, "Rate must be positive");

        uint agreementId = nextAgreementId;
        agreements[agreementId] = RentalAgreement(
            agreementId,
            msg.sender,
            _renter,
            _machineId,
            _startDate,
            _endDate,
            true,
            _rate
        );
        nextAgreementId++;

        emit AgreementCreated(agreementId, msg.sender, _renter, _machineId, _startDate, _endDate, _rate);
    }

    function terminateAgreement(uint _agreementId) public {
        require(agreements[_agreementId].isActive, "Agreement is not active");
        require(msg.sender == agreements[_agreementId].owner || msg.sender == agreements[_agreementId].renter, "Only owner or renter can terminate");

        agreements[_agreementId].isActive = false;
        emit AgreementTerminated(_agreementId);
    }

    function getAgreement(uint _agreementId) public view returns (RentalAgreement memory) {
        return agreements[_agreementId];
    }
}