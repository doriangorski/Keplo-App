#!/usr/bin/env python3

import json

def find_reviewanalysis_node():
    with open('attached_assets/Product_Analysis-5_1753191412489.json', 'r') as f:
        data = json.load(f)
    
    # Find the reviewAnalysis node
    for node in data['nodes']:
        if node.get('id') == '770d4a29-dcbd-4f75-86b5-9b8a62a0b324':
            print("=== REVIEWANALYSIS NODE FOUND ===")
            print(f"Node Name: {node.get('name')}")
            print(f"Node ID: {node.get('id')}")
            print(f"Node Type: {node.get('type')}")
            print(f"Position: {node.get('position')}")
            print("\n=== PARAMETERS ===")
            
            parameters = node.get('parameters', {})
            if 'jsCode' in parameters:
                print("JavaScript Code:")
                print("=" * 50)
                print(parameters['jsCode'])
                print("=" * 50)
            else:
                print("No jsCode found in parameters!")
                print("Available parameter keys:", list(parameters.keys()))
                for key, value in parameters.items():
                    print(f"{key}: {value}")
            
            return node
    
    print("reviewAnalysis node not found!")
    return None

if __name__ == "__main__":
    find_reviewanalysis_node()