import { ethers } from 'ethers';
import contractAddress from '../contractAddress.json';

// Contract ABI
const contractABI = [
  "function createAgreement(address _renter, string memory _machineId, uint _startDate, uint _endDate, uint _rate) public",
  "function getAgreement(uint _agreementId) public view returns (tuple(uint id, address owner, address renter, string machineId, uint startDate, uint endDate, bool isActive, uint rate))",
  "function completeAgreement(uint _agreementId) public",
  "function agreements(uint) public view returns (uint id, address owner, address renter, string machineId, uint startDate, uint endDate, bool isActive, uint rate)",
  "function nextAgreementId() public view returns (uint)",
  "event AgreementCreated(uint id, address owner, address renter, string machineId, uint startDate, uint endDate, uint rate)",
  "event AgreementCompleted(uint id)"
];

let contract;
let provider;
let signer;

// Initialize blockchain connection
export const initializeBlockchain = async () => {
  if (typeof window.ethereum !== 'undefined') {
    try {
      // Request account access
      await window.ethereum.request({ method: 'eth_requestAccounts' });
      
      provider = new ethers.BrowserProvider(window.ethereum);
      signer = await provider.getSigner();
      contract = new ethers.Contract(contractAddress.address, contractABI, signer);
      
      return { success: true, contract };
    } catch (error) {
      console.error('Error initializing blockchain:', error);
      return { success: false, error: error.message };
    }
  } else {
    return { success: false, error: 'MetaMask is not installed' };
  }
};

// Check if blockchain is connected
export const isBlockchainConnected = () => {
  return contract !== undefined;
};

// Get connected wallet address
export const getWalletAddress = async () => {
  if (signer) {
    return await signer.getAddress();
  }
  return null;
};

// Create rental agreement
export const createRentalAgreement = async (renterAddress, machineId, startDate, endDate, rate) => {
  if (!contract) {
    const initResult = await initializeBlockchain();
    if (!initResult.success) {
      return initResult;
    }
  }

  try {
    const tx = await contract.createAgreement(
      renterAddress,
      machineId,
      startDate,
      endDate,
      rate
    );

    const receipt = await tx.wait();
    
    // Find the AgreementCreated event in the receipt
    const event = receipt.logs?.find(log => {
      try {
        const parsedLog = contract.interface.parseLog(log);
        return parsedLog?.name === 'AgreementCreated';
      } catch {
        return false;
      }
    });
    
    const agreementId = event ? contract.interface.parseLog(event).args.id.toString() : null;
    
    return { 
      success: true, 
      receipt,
      agreementId 
    };
  } catch (error) {
    console.error('Error creating rental agreement:', error);
    return { 
      success: false, 
      error: error.message,
      code: error.code 
    };
  }
};

// Get agreement details
export const getAgreement = async (agreementId) => {
  if (!contract) {
    const initResult = await initializeBlockchain();
    if (!initResult.success) {
      return initResult;
    }
  }

  try {
    const agreement = await contract.getAgreement(agreementId);
    return {
      success: true,
      agreement: {
        id: agreement.id.toString(),
        owner: agreement.owner,
        renter: agreement.renter,
        machineId: agreement.machineId,
        startDate: new Date(Number(agreement.startDate) * 1000),
        endDate: new Date(Number(agreement.endDate) * 1000),
        isActive: agreement.isActive,
        rate: ethers.formatEther(agreement.rate)
      }
    };
  } catch (error) {
    console.error('Error getting agreement:', error);
    return { success: false, error: error.message };
  }
};

// Complete agreement
export const completeAgreement = async (agreementId) => {
  if (!contract) {
    const initResult = await initializeBlockchain();
    if (!initResult.success) {
      return initResult;
    }
  }

  try {
    const tx = await contract.completeAgreement(agreementId);
    const receipt = await tx.wait();
    return { success: true, receipt };
  } catch (error) {
    console.error('Error completing agreement:', error);
    return { success: false, error: error.message };
  }
};

// Get agreements count
export const getAgreementsCount = async () => {
  if (!contract) {
    const initResult = await initializeBlockchain();
    if (!initResult.success) {
      return initResult;
    }
  }

  try {
    const count = await contract.nextAgreementId();
    return { success: true, count: Number(count) };
  } catch (error) {
    console.error('Error getting agreements count:', error);
    return { success: false, error: error.message };
  }
};

// Get all agreements
export const getAllAgreements = async () => {
  const { success, count, error } = await getAgreementsCount();
  
  if (!success) {
    return { success: false, error };
  }

  const agreements = [];
  
  for (let i = 0; i < count; i++) {
    try {
      const agreement = await contract.agreements(i);
      agreements.push({
        id: agreement.id.toString(),
        owner: agreement.owner,
        renter: agreement.renter,
        machineId: agreement.machineId,
        startDate: new Date(Number(agreement.startDate) * 1000),
        endDate: new Date(Number(agreement.endDate) * 1000),
        isActive: agreement.isActive,
        rate: ethers.formatEther(agreement.rate)
      });
    } catch (error) {
      console.error(`Error getting agreement ${i}:`, error);
    }
  }

  return { success: true, agreements };
};

// Get user's agreements (as owner or renter)
export const getUserAgreements = async () => {
  const { success, agreements, error } = await getAllAgreements();
  
  if (!success) {
    return { success: false, error };
  }

  const userAddress = await getWalletAddress();
  const userAgreements = agreements.filter(agreement => 
    agreement.owner.toLowerCase() === userAddress.toLowerCase() || 
    agreement.renter.toLowerCase() === userAddress.toLowerCase()
  );

  return { success: true, agreements: userAgreements };
};

// Calculate rental cost
export const calculateRentalCost = (rate, startDate, endDate) => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
  return days * parseFloat(rate);
};

// Format ether value
export const formatEther = (value) => {
  return ethers.formatEther(value);
};

// Parse ether value
export const parseEther = (value) => {
  return ethers.parseEther(value.toString());
};

// Listen to contract events
export const listenToAgreementEvents = (callback) => {
  if (!contract) {
    initializeBlockchain();
  }

  contract.on('AgreementCreated', (id, owner, renter, machineId, startDate, endDate, rate, event) => {
    callback({
      type: 'AgreementCreated',
      id: id.toString(),
      owner,
      renter,
      machineId,
      startDate: new Date(Number(startDate) * 1000),
      endDate: new Date(Number(endDate) * 1000),
      rate: ethers.formatEther(rate),
      transactionHash: event.transactionHash
    });
  });

  contract.on('AgreementCompleted', (id, event) => {
    callback({
      type: 'AgreementCompleted',
      id: id.toString(),
      transactionHash: event.transactionHash
    });
  });
};

// Remove event listeners
export const removeEventListeners = () => {
  if (contract) {
    contract.removeAllListeners('AgreementCreated');
    contract.removeAllListeners('AgreementCompleted');
  }
};

// Switch to local network
export const switchToLocalNetwork = async () => {
  if (typeof window.ethereum !== 'undefined') {
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: '0x7A69' }], // 31337 in hex
      });
      return { success: true };
    } catch (switchError) {
      // This error code indicates that the chain has not been added to MetaMask.
      if (switchError.code === 4902) {
        try {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [
              {
                chainId: '0x7A69',
                chainName: 'Hardhat Local',
                rpcUrls: ['http://127.0.0.1:8545'],
                nativeCurrency: {
                  name: 'Ethereum',
                  symbol: 'ETH',
                  decimals: 18,
                },
              },
            ],
          });
          return { success: true };
        } catch (addError) {
          return { success: false, error: addError.message };
        }
      }
      return { success: false, error: switchError.message };
    }
  }
  return { success: false, error: 'MetaMask not installed' };
};

export default {
  initializeBlockchain,
  isBlockchainConnected,
  getWalletAddress,
  createRentalAgreement,
  getAgreement,
  completeAgreement,
  getAgreementsCount,
  getAllAgreements,
  getUserAgreements,
  calculateRentalCost,
  formatEther,
  parseEther,
  listenToAgreementEvents,
  removeEventListeners,
  switchToLocalNetwork
};