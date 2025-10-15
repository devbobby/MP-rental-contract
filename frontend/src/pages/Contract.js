import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { 
  initializeBlockchain, 
  createRentalAgreement, 
  getWalletAddress,
  calculateRentalCost,
  parseEther,
  switchToLocalNetwork
} from '../services/blockchain';

const Contract = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { machine } = location.state || {};
  
  const [formData, setFormData] = useState({
    startDate: '',
    endDate: '',
    rate: machine?.rentPrice ? (machine.rentPrice / 2000).toFixed(6) : '0.001'
  });
  const [loading, setLoading] = useState(false);
  const [blockchainInitialized, setBlockchainInitialized] = useState(false);
  const [blockchainError, setBlockchainError] = useState('');
  const [totalCost, setTotalCost] = useState(0);
  const [userWallet, setUserWallet] = useState('');

  useEffect(() => {
    initializeBlockchainService();
    calculateTotalCost();
  }, [formData.startDate, formData.endDate, formData.rate]);

  const initializeBlockchainService = async () => {
    const result = await initializeBlockchain();
    if (result.success) {
      setBlockchainInitialized(true);
      setBlockchainError('');
      
      // Get user's wallet address
      const walletAddress = await getWalletAddress();
      setUserWallet(walletAddress);
    } else {
      setBlockchainError(result.error);
      setBlockchainInitialized(false);
    }
  };

  const calculateTotalCost = () => {
    if (formData.startDate && formData.endDate && formData.rate) {
      const cost = calculateRentalCost(formData.rate, formData.startDate, formData.endDate);
      setTotalCost(cost);
    } else {
      setTotalCost(0);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSwitchToLocalNetwork = async () => {
    setLoading(true);
    const result = await switchToLocalNetwork();
    if (result.success) {
      // Reinitialize blockchain after network switch
      await initializeBlockchainService();
    } else {
      setBlockchainError('Failed to switch network: ' + result.error);
    }
    setLoading(false);
  };

  const validateForm = () => {
    if (!formData.startDate) {
      return 'Please select start date';
    }
    if (!formData.endDate) {
      return 'Please select end date';
    }
    if (new Date(formData.startDate) >= new Date(formData.endDate)) {
      return 'End date must be after start date';
    }
    if (parseFloat(formData.rate) <= 0) {
      return 'Rate must be greater than 0';
    }
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!user) {
      alert('Please login to create a rental agreement');
      navigate('/login');
      return;
    }

    if (!blockchainInitialized) {
      alert('Please connect to blockchain first');
      return;
    }

    const validationError = validateForm();
    if (validationError) {
      alert(validationError);
      return;
    }

    setLoading(true);
    try {
      // Convert dates to Unix timestamp
      const startTimestamp = Math.floor(new Date(formData.startDate).getTime() / 1000);
      const endTimestamp = Math.floor(new Date(formData.endDate).getTime() / 1000);

      // Get current user's wallet address
      const userWalletAddress = await getWalletAddress();

      // Parse rate to wei
      const rateInWei = parseEther(formData.rate.toString());

      // Create contract on blockchain
      const result = await createRentalAgreement(
        machine.owner.walletAddress,
        machine._id,
        startTimestamp,
        endTimestamp,
        rateInWei.toString()
      );

      if (!result.success) {
        if (result.code === 'INSUFFICIENT_FUNDS') {
          throw new Error('Insufficient funds in your wallet for gas fees');
        } else if (result.code === 'ACTION_REJECTED') {
          throw new Error('Transaction was rejected by user');
        } else {
          throw new Error(result.error);
        }
      }

      // Create rental record in backend
      const rentalData = {
        machine: machine._id,
        owner: machine.owner._id,
        startDate: formData.startDate,
        endDate: formData.endDate,
        totalPrice: totalCost * 2000, // Convert back to USD equivalent
        blockchainAgreementId: result.agreementId
      };

      await axios.post('http://localhost:5000/api/rentals', rentalData);

      alert(`Rental agreement created successfully!\nAgreement ID: ${result.agreementId}\nTransaction confirmed on blockchain!`);
      navigate('/machinery');
    } catch (error) {
      console.error('Error creating agreement:', error);
      alert('Error creating rental agreement: ' + error.message);
    }
    setLoading(false);
  };

  if (!machine) {
    return (
      <div className="contract-page">
        <div className="container">
          <div className="error">
            <h2>No Machine Selected</h2>
            <p>Please go back and select a machine to rent.</p>
            <button onClick={() => navigate('/machinery')} className="btn btn-primary">
              Browse Machinery
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="contract-page">
      <div className="container">
        <h1>Create Rental Agreement</h1>
        
        {/* Blockchain Connection Status */}
        {!blockchainInitialized && (
          <div className="warning">
            <h3>Blockchain Connection Required</h3>
            <p>{blockchainError || 'Connecting to blockchain...'}</p>
            <div className="action-buttons">
              <button 
                onClick={initializeBlockchainService} 
                className="btn btn-secondary"
                disabled={loading}
              >
                Retry Connection
              </button>
              <button 
                onClick={handleSwitchToLocalNetwork} 
                className="btn btn-primary"
                disabled={loading}
              >
                Switch to Local Network
              </button>
            </div>
            <p className="help-text">
              Make sure you have MetaMask installed and connected to the local Hardhat network (Chain ID: 31337).
            </p>
          </div>
        )}

        {blockchainInitialized && userWallet && (
          <div className="success">
            <p>✅ Connected to Blockchain</p>
            <p><strong>Your Wallet:</strong> {userWallet}</p>
          </div>
        )}

        <div className="contract-form">
          {/* Machine Information */}
          <div className="machine-info card">
            <h2>Machine Details</h2>
            <div className="info-grid">
              <div className="info-item">
                <strong>Name:</strong> {machine.name}
              </div>
              <div className="info-item">
                <strong>Daily Rate:</strong> ${machine.rentPrice} ({(machine.rentPrice / 2000).toFixed(6)} ETH)
              </div>
              <div className="info-item">
                <strong>Location:</strong> {machine.location}
              </div>
              <div className="info-item">
                <strong>Owner:</strong> {machine.owner.name}
              </div>
              <div className="info-item">
                <strong>Owner Wallet:</strong> 
                <span className="wallet-address">{machine.owner.walletAddress}</span>
              </div>
            </div>
          </div>

          {/* Rental Agreement Form */}
          <div className="agreement-form card">
            <h2>Rental Agreement Details</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label>Start Date:</label>
                  <input
                    type="date"
                    name="startDate"
                    value={formData.startDate}
                    onChange={handleChange}
                    min={new Date().toISOString().split('T')[0]}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>End Date:</label>
                  <input
                    type="date"
                    name="endDate"
                    value={formData.endDate}
                    onChange={handleChange}
                    min={formData.startDate || new Date().toISOString().split('T')[0]}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Daily Rate (ETH):</label>
                <input
                  type="number"
                  name="rate"
                  value={formData.rate}
                  onChange={handleChange}
                  step="0.001"
                  min="0.001"
                  required
                />
                <small>Current rate: ${machine.rentPrice} ≈ {(machine.rentPrice / 2000).toFixed(6)} ETH</small>
              </div>

              {/* Cost Summary */}
              {totalCost > 0 && (
                <div className="cost-summary">
                  <h3>Cost Summary</h3>
                  <div className="cost-item">
                    <span>Daily Rate:</span>
                    <span>{formData.rate} ETH</span>
                  </div>
                  <div className="cost-item">
                    <span>Rental Period:</span>
                    <span>
                      {Math.ceil((new Date(formData.endDate) - new Date(formData.startDate)) / (1000 * 60 * 60 * 24))} days
                    </span>
                  </div>
                  <div className="cost-item total">
                    <span>Total Cost:</span>
                    <span>{totalCost.toFixed(6)} ETH</span>
                  </div>
                  <div className="cost-item">
                    <span>Equivalent USD:</span>
                    <span>${(totalCost * 2000).toFixed(2)}</span>
                  </div>
                </div>
              )}

              <button 
                type="submit" 
                className="btn btn-primary btn-large btn-block"
                disabled={loading || !blockchainInitialized}
              >
                {loading ? (
                  <>
                    <span className="spinner"></span>
                    Creating Agreement on Blockchain...
                  </>
                ) : (
                  'Create Rental Agreement on Blockchain'
                )}
              </button>

              {!blockchainInitialized && (
                <p className="help-text">
                  Please connect to blockchain first to create the agreement.
                </p>
              )}
            </form>
          </div>

          {/* Agreement Terms */}
          <div className="terms card">
            <h3>Agreement Terms</h3>
            <ul>
              <li>This agreement will be stored permanently on the blockchain</li>
              <li>Both parties agree to the terms and conditions</li>
              <li>The machine must be returned in the same condition</li>
              <li>Any damages will be subject to additional charges</li>
              <li>The agreement can only be completed by either party</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Contract;